import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Prisma } from '@prisma/client'
import * as bcrypt from 'bcrypt'
import { v4 as uuidv4, v5 as uuidv5 } from 'uuid'
import { authenticator } from 'otplib'
import { toDataURL } from 'qrcode'
import { PrismaService } from '../../prisma/prisma.service'
import { RedisService } from '../../redis/redis.service'
import { NotificationService } from '../../common/services/notification.service'
import {
  RegisterDto,
  LoginDto,
  SendOtpDto,
  VerifyOtpDto,
  OtpLoginDto,
  RefreshDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  DeviceInfoDto,
} from './dto'
import { JwtPayload, TokenPair, AuthResult } from './interfaces'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)
  private readonly NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private notificationService: NotificationService,
  ) {}

  async register(dto: RegisterDto): Promise<{ id: string; phone: string; email?: string; message: string }> {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(dto.email ? [{ email: dto.email }] : []),
          { phone: dto.phone },
        ],
      },
    })

    if (existing) {
      if (existing.email === dto.email) {
        throw new ConflictException('Email already registered')
      }
      throw new ConflictException('Phone number already registered')
    }

    const passwordHash = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        email: dto.email || null,
        phone: dto.phone,
        firstName: dto.firstName,
        lastName: dto.lastName,
        passwordHash,
        kycTier: 'UNVERIFIED',
        isActive: true,
        wallet: {
          create: {
            balance: 0,
            holdBalance: 0,
            currency: 'GHS',
            dailyLimit: 50000,
            monthlyLimit: 500000,
            isActive: true,
          },
        },
        ...(dto.referralCode && {
          referredBy: {
            connect: { referralCode: dto.referralCode },
          },
        }),
      },
      select: {
        id: true,
        phone: true,
        email: true,
      },
    })

    await this.sendOtp({
      recipient: dto.phone,
      purpose: 'PHONE_VERIFICATION',
    } as SendOtpDto)

    this.logger.log(`User registered: ${user.id}`)

    return {
      id: user.id,
      phone: user.phone,
      email: user.email || undefined,
      message: 'Registration successful. Verify your phone with the OTP sent.',
    }
  }

  async login(dto: LoginDto, device?: DeviceInfoDto): Promise<AuthResult> {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.identifier },
          { phone: dto.identifier },
        ],
      },
      include: {
        wallet: { select: { dailyLimit: true, monthlyLimit: true } },
        admin: { select: { isSuperAdmin: true } },
      },
    })

    if (!user) {
      throw new UnauthorizedException('Invalid credentials')
    }

    if (!user.isActive || user.deletedAt) {
      throw new ForbiddenException('Account is deactivated')
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remaining = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
      throw new ForbiddenException(`Account locked. Try again in ${remaining} minutes.`)
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash)
    if (!passwordValid) {
      await this.handleFailedLogin(user.id)
      throw new UnauthorizedException('Invalid credentials')
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    })

    if (user.isTwoFactorEnabled) {
      if (!dto.twoFactorCode) {
        return {
          user: {
            id: user.id,
            email: user.email,
            phone: user.phone,
            firstName: user.firstName,
            lastName: user.lastName,
            kycTier: user.kycTier,
            isTwoFactorEnabled: true,
            isAdmin: !!user.admin?.isSuperAdmin,
          },
          tokens: { accessToken: '', refreshToken: '', expiresIn: 0 },
        }
      }

      const isValid2fa = authenticator.verify({
        token: dto.twoFactorCode,
        secret: user.twoFactorSecret!,
      })
      if (!isValid2fa) {
        throw new UnauthorizedException('Invalid 2FA code')
      }
    }

    const tokens = await this.createTokenPair(user.id, user.email, user.phone, user.kycTier, [])

    await this.createSession(user.id, tokens.refreshToken, device)

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        kycTier: user.kycTier,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        isAdmin: !!user.admin?.isSuperAdmin,
      },
      tokens,
    }
  }

  async refresh(dto: RefreshDto): Promise<TokenPair> {
    let payload: JwtPayload
    try {
      payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>('auth.jwt.secret'),
      })
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }

    if (payload.sub !== 'refresh') {
      throw new UnauthorizedException('Invalid token type')
    }

    const session = await this.prisma.session.findUnique({
      where: { tokenHash: await this.hashToken(dto.refreshToken) },
    })

    if (!session || !session.isActive || session.revokedAt) {
      if (session && session.isActive) {
        await this.prisma.session.update({
          where: { id: session.id },
          data: { isActive: false, revokedAt: new Date(), revocationReason: 'token_reuse' },
        })
        await this.prisma.user.update({
          where: { id: session.userId },
          data: { isActive: false },
        })
        throw new ForbiddenException('Token reuse detected — account suspended')
      }
      throw new UnauthorizedException('Invalid refresh token')
    }

    const user = await this.prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, phone: true, kycTier: true, isActive: true, deletedAt: true },
    })

    if (!user || !user.isActive || user.deletedAt) {
      throw new ForbiddenException('Account is deactivated')
    }

    const tokens = await this.createTokenPair(user.id, user.email, user.phone, user.kycTier, [])

    await this.prisma.session.update({
      where: { id: session.id },
      data: { isActive: false, revokedAt: new Date(), revocationReason: 'rotated' },
    })

    await this.createSession(user.id, tokens.refreshToken)

    return tokens
  }

  async logout(refreshToken: string): Promise<void> {
    const hash = await this.hashToken(refreshToken)
    await this.prisma.session.updateMany({
      where: { tokenHash: hash, isActive: true },
      data: { isActive: false, revokedAt: new Date(), revocationReason: 'user_logout' },
    })
  }

  async sendOtp(dto: SendOtpDto): Promise<{ message: string }> {
    const code = this.generateOtpCode()
    const ttl = this.configService.get<number>('auth.otp.ttl', 300)
    const key = `${dto.purpose}:${dto.recipient}`

    const cooldownKey = `otp:cooldown:${key}`
    const cooldownExists = await this.redis.exists(cooldownKey)
    if (cooldownExists) {
      throw new BadRequestException('Please wait before requesting another code')
    }

    await this.redis.storeOtp(key, code, ttl)
    await this.redis.set(cooldownKey, '1', 60)

    const isEmail = dto.recipient.includes('@')
    if (isEmail) {
      await this.notificationService.sendOtpEmail(dto.recipient, code, dto.purpose)
    } else {
      await this.notificationService.sendOtpSms(dto.recipient, code)
    }

    this.logger.log(`OTP sent for ${dto.purpose} to ${dto.recipient}`)
    return { message: 'OTP sent successfully' }
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ message: string; verified: boolean }> {
    const key = `${dto.purpose}:${dto.recipient}`
    const maxAttempts = this.configService.get<number>('auth.otp.maxAttempts', 5)

    const attempts = await this.redis.getOtpAttempts(key)
    if (attempts >= maxAttempts) {
      await this.redis.deleteOtp(key)
      throw new BadRequestException('Too many attempts. Request a new code.')
    }

    const isValid = await this.redis.verifyOtp(key, dto.code)
    if (!isValid) {
      await this.redis.incrementOtpAttempts(key)
      throw new BadRequestException('Invalid OTP code')
    }

    await this.redis.deleteOtp(key)

    const isEmail = dto.recipient.includes('@')
    if (isEmail && dto.purpose === 'EMAIL_VERIFICATION') {
      await this.prisma.user.updateMany({
        where: { email: dto.recipient },
        data: { emailVerifiedAt: new Date() },
      })
    } else if (!isEmail && dto.purpose === 'PHONE_VERIFICATION') {
      await this.prisma.user.updateMany({
        where: { phone: dto.recipient },
        data: { phoneVerifiedAt: new Date() },
      })
    }

    return { message: 'OTP verified successfully', verified: true }
  }

  async sendOtpSimple(phone: string): Promise<{ message: string }> {
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const key = `otp:${phone}`
    await this.redis.set(key, code, 300)
    this.logger.log(`OTP for ${phone}: ${code}`)
    return { message: 'OTP sent successfully' }
  }

  async verifyOtpSimple(phone: string, code: string): Promise<{ valid: boolean }> {
    const key = `otp:${phone}`
    const stored = await this.redis.get(key)
    if (!stored || stored !== code) {
      return { valid: false }
    }
    await this.redis.del(key)
    return { valid: true }
  }

  async loginWithOtp(dto: OtpLoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
      include: {
        wallet: { select: { dailyLimit: true, monthlyLimit: true } },
        admin: { select: { isSuperAdmin: true } },
      },
    })

    if (!user) {
      throw new UnauthorizedException('User not found')
    }

    if (!user.isActive || user.deletedAt) {
      throw new ForbiddenException('Account is deactivated')
    }

    const purpose = dto.purpose || 'LOGIN'
    const otpKey = `${purpose}:${dto.phone}`
    const valid = await this.redis.verifyOtp(otpKey, dto.code)
    if (!valid) {
      throw new BadRequestException('Invalid or expired OTP')
    }
    await this.redis.deleteOtp(otpKey)
    if (purpose === 'PHONE_VERIFICATION') {
      await this.prisma.user.updateMany({ where: { phone: dto.phone }, data: { phoneVerifiedAt: new Date() } })
    }

    const tokens = await this.createTokenPair(user.id, user.email, user.phone, user.kycTier, [])
    await this.createSession(user.id, tokens.refreshToken)

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        kycTier: user.kycTier,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        isAdmin: !!user.admin?.isSuperAdmin,
      },
      tokens,
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string; purpose: string }> {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.identifier },
          { phone: dto.identifier },
        ],
      },
    })

    if (!user) {
      return { message: 'If the account exists, a reset code has been sent.', purpose: 'PASSWORD_RESET' }
    }

    const isEmail = dto.identifier.includes('@')
    const purpose = 'PASSWORD_RESET'
    const recipient = isEmail ? user.email! : user.phone

    await this.sendOtp({ recipient, purpose } as SendOtpDto)

    return { message: 'If the account exists, a reset code has been sent.', purpose }
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.identifier },
          { phone: dto.identifier },
        ],
      },
    })

    if (!user) {
      throw new BadRequestException('Invalid reset request')
    }

    const purpose = 'PASSWORD_RESET'
    const key = `${purpose}:${dto.identifier}`
    const isValid = await this.redis.verifyOtp(key, dto.otpCode)

    if (!isValid) {
      throw new BadRequestException('Invalid or expired OTP')
    }

    await this.redis.deleteOtp(key)

    const passwordHash = await bcrypt.hash(dto.newPassword, 12)
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    })

    await this.prisma.session.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false, revokedAt: new Date(), revocationReason: 'password_reset' },
    })

    return { message: 'Password reset successfully. All sessions have been revoked.' }
  }

  async setupTwoFactor(userId: string, enable: boolean): Promise<{ qrCode?: string; secret?: string; enabled: boolean }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new UnauthorizedException()

    if (!enable) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { isTwoFactorEnabled: false, twoFactorSecret: null },
      })
      return { enabled: false }
    }

    const secret = authenticator.generateSecret()
    const appName = this.configService.get<string>('auth.twoFactor.appName', 'MoMoGlobal')
    const otpauth = authenticator.keyuri(user.email || user.phone, appName, secret)
    const qrCode = await toDataURL(otpauth)

    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret, isTwoFactorEnabled: true },
    })

    return { qrCode, secret, enabled: true }
  }

  async verifyTwoFactor(userId: string, code: string): Promise<{ valid: boolean }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user || !user.twoFactorSecret) {
      throw new BadRequestException('2FA not configured')
    }

    const valid = authenticator.verify({ token: code, secret: user.twoFactorSecret })
    return { valid }
  }

  async getSessions(userId: string): Promise<any[]> {
    const sessions = await this.prisma.session.findMany({
      where: { userId },
      orderBy: { lastActivityAt: 'desc' },
      select: {
        id: true,
        deviceName: true,
        deviceType: true,
        os: true,
        osVersion: true,
        appVersion: true,
        isActive: true,
        createdAt: true,
        lastActivityAt: true,
        revokedAt: true,
        revocationReason: true,
      },
    })
    return sessions
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId },
    })
    if (!session) throw new BadRequestException('Session not found')

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isActive: false, revokedAt: new Date(), revocationReason: 'user_revoked' },
    })
  }

  async revokeAllSessions(userId: string, exceptSessionId?: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        userId,
        isActive: true,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { isActive: false, revokedAt: new Date(), revocationReason: 'user_revoked_all' },
    })
  }

  async generateTokens(userId: string, isAdmin: boolean): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = this.jwtService.sign(
      { sub: userId, isAdmin },
      {
        secret: this.configService.get<string>('auth.jwt.secret'),
        expiresIn: 900,
      },
    )

    const refreshToken = this.jwtService.sign(
      { sub: userId, type: 'refresh' },
      {
        secret: this.configService.get<string>('auth.jwt.secret'),
        expiresIn: 604800,
      },
    )

    return { accessToken, refreshToken }
  }

  private async createTokenPair(
    userId: string,
    email: string | null,
    phone: string,
    kycTier: string,
    roles: string[],
  ): Promise<TokenPair> {
    const accessPayload: JwtPayload = {
      sub: userId,
      email: email || '',
      phone,
      roles,
      kycTier,
    }

    const refreshId = uuidv4()
    const refreshPayload: JwtPayload = {
      sub: 'refresh',
      email: email || '',
      phone,
      roles,
      kycTier,
    }

    const accessToken = this.jwtService.sign(accessPayload, {
      secret: this.configService.get<string>('auth.jwt.secret'),
      expiresIn: this.configService.get<number>('auth.jwt.accessTokenTtl', 900),
      issuer: this.configService.get<string>('auth.jwt.issuer'),
      audience: this.configService.get<string>('auth.jwt.audience'),
      jwtid: uuidv4(),
    })

    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.configService.get<string>('auth.jwt.secret'),
      expiresIn: this.configService.get<number>('auth.jwt.refreshTokenTtl', 604800),
      issuer: this.configService.get<string>('auth.jwt.issuer'),
      audience: this.configService.get<string>('auth.jwt.audience'),
      jwtid: refreshId,
    })

    return {
      accessToken,
      refreshToken,
      expiresIn: this.configService.get<number>('auth.jwt.accessTokenTtl', 900),
    }
  }

  private async createSession(userId: string, refreshToken: string, device?: DeviceInfoDto): Promise<void> {
    const tokenHash = await this.hashToken(refreshToken)

    await this.prisma.session.create({
      data: {
        userId,
        tokenHash,
        deviceId: device?.deviceId || null,
        deviceType: device?.deviceType || 'unknown',
        deviceName: device?.deviceName || null,
        os: device?.os || null,
        osVersion: device?.osVersion || null,
        appVersion: device?.appVersion || null,
        pushToken: device?.pushToken || null,
        isActive: true,
        lastActivityAt: new Date(),
      },
    })
  }

  private async handleFailedLogin(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { failedLoginAttempts: true },
    })

    const attempts = (user?.failedLoginAttempts || 0) + 1
    const lockThreshold = 5

    const updateData: any = { failedLoginAttempts: attempts }

    if (attempts >= lockThreshold) {
      updateData.lockedUntil = new Date(Date.now() + 15 * 60 * 1000)
      this.logger.warn(`User ${userId} locked for 15 minutes (${attempts} failed attempts)`)
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    })
  }

  private generateOtpCode(): string {
    const length = this.configService.get<number>('auth.otp.length', 6)
    const digits = '0123456789'
    let code = ''
    for (let i = 0; i < length; i++) {
      code += digits[Math.floor(Math.random() * 10)]
    }
    return code
  }

  private async hashToken(token: string): Promise<string> {
    const crypto = await import('node:crypto')
    return crypto.createHash('sha256').update(token).digest('hex')
  }
}
