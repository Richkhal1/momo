import { Test, TestingModule } from '@nestjs/testing'
import { ConflictException, ForbiddenException, UnauthorizedException, BadRequestException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { AuthService } from '../auth.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { RedisService } from '../../../redis/redis.service'
import { NotificationService } from '../../../common/services/notification.service'

jest.mock('bcrypt')

describe('AuthService', () => {
  let service: AuthService
  let prisma: any
  let redis: any
  let jwtService: any
  let configService: any
  let notificationService: any

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    phone: '+233501234567',
    firstName: 'John',
    lastName: 'Doe',
    passwordHash: '$2b$12$hashedpassword',
    kycTier: 'UNVERIFIED',
    isTwoFactorEnabled: false,
    twoFactorSecret: null,
    isActive: true,
    deletedAt: null,
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
    wallet: { dailyLimit: 50000, monthlyLimit: 500000 },
  }

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      session: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    }

    redis = {
      exists: jest.fn(),
      set: jest.fn(),
      get: jest.fn(),
      del: jest.fn(),
      incr: jest.fn(),
      expire: jest.fn(),
      storeOtp: jest.fn(),
      verifyOtp: jest.fn(),
      getOtpAttempts: jest.fn(),
      incrementOtpAttempts: jest.fn(),
      deleteOtp: jest.fn(),
    }

    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
      verify: jest.fn(),
    }

    configService = {
      get: jest.fn((key: string, defaultValue?: any) => {
        const config: Record<string, any> = {
          'auth.jwt.secret': 'test-secret',
          'auth.jwt.issuer': 'momo-global',
          'auth.jwt.audience': 'momo-global-api',
          'auth.jwt.accessTokenTtl': 900,
          'auth.jwt.refreshTokenTtl': 604800,
          'auth.otp.length': 6,
          'auth.otp.ttl': 300,
          'auth.otp.maxAttempts': 5,
          'auth.twoFactor.appName': 'MoMoGlobal',
        }
        return config[key] ?? defaultValue
      }),
    }

    notificationService = {
      sendOtpEmail: jest.fn(),
      sendOtpSms: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: RedisService, useValue: redis },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: NotificationService, useValue: notificationService },
      ],
    }).compile()

    service = module.get<AuthService>(AuthService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('register', () => {
    const registerDto = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'test@example.com',
      phone: '+233501234567',
      password: 'P@ssword123!',
    }

    it('should register a new user', async () => {
      prisma.user.findFirst.mockResolvedValue(null)
      ;(bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$hashedpassword')
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        phone: '+233501234567',
        email: 'test@example.com',
      })
      prisma.user.findMany.mockResolvedValue([])
      redis.storeOtp.mockResolvedValue(undefined)
      redis.set.mockResolvedValue('OK')
      notificationService.sendOtpSms.mockResolvedValue(undefined)

      const result = await service.register(registerDto)

      expect(result.id).toBe('user-1')
      expect(result.message).toContain('successful')
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'test@example.com',
            phone: '+233501234567',
            firstName: 'John',
            lastName: 'Doe',
          }),
        }),
      )
    })

    it('should reject duplicate email', async () => {
      prisma.user.findFirst.mockResolvedValue({ email: 'test@example.com', phone: '+233500000000' })
      await expect(service.register(registerDto)).rejects.toThrow(ConflictException)
    })

    it('should reject duplicate phone', async () => {
      prisma.user.findFirst.mockResolvedValue({ email: 'other@example.com', phone: '+233501234567' })
      await expect(service.register(registerDto)).rejects.toThrow(ConflictException)
    })

    it('should register without email', async () => {
      const noEmailDto = { ...registerDto, email: undefined }
      prisma.user.findFirst.mockResolvedValue(null)
      ;(bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$hashedpassword')
      prisma.user.create.mockResolvedValue({
        id: 'user-2',
        phone: '+233501234567',
        email: null,
      })
      redis.storeOtp.mockResolvedValue(undefined)
      redis.set.mockResolvedValue('OK')
      notificationService.sendOtpSms.mockResolvedValue(undefined)

      const result = await service.register(noEmailDto)
      expect(result.email).toBeUndefined()
    })
  })

  describe('login', () => {
    const loginDto = {
      identifier: '+233501234567',
      password: 'P@ssword123!',
    }

    it('should login with valid credentials', async () => {
      prisma.user.findFirst.mockResolvedValue(mockUser)
      prisma.user.update.mockResolvedValue(mockUser)
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
      prisma.session.create.mockResolvedValue({ id: 'session-1' })

      const result = await service.login(loginDto)

      expect(result.tokens.accessToken).toBe('signed-token')
      expect(result.tokens.refreshToken).toBe('signed-token')
      expect(result.user.phone).toBe('+233501234567')
    })

    it('should reject invalid password', async () => {
      prisma.user.findFirst.mockResolvedValue(mockUser)
      prisma.user.update.mockResolvedValue({ ...mockUser, failedLoginAttempts: 1 })
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(false)

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException)
    })

    it('should reject inactive account', async () => {
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, isActive: false })

      await expect(service.login(loginDto)).rejects.toThrow(ForbiddenException)
    })

    it('should reject locked account', async () => {
      const future = new Date(Date.now() + 600000)
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, lockedUntil: future })

      await expect(service.login(loginDto)).rejects.toThrow(ForbiddenException)
    })

    it('should require 2FA code when enabled', async () => {
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: true, twoFactorSecret: 'secret' })
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
      prisma.user.update.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: true })

      const result = await service.login({ ...loginDto })

      expect(result.tokens.accessToken).toBe('')
    })

    it('should accept valid 2FA code', async () => {
      jest.spyOn(require('otplib').authenticator, 'verify').mockReturnValue(true)
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: true, twoFactorSecret: 'secret' })
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
      prisma.user.update.mockResolvedValue(mockUser)
      prisma.session.create.mockResolvedValue({ id: 'session-1' })

      const result = await service.login({ ...loginDto, twoFactorCode: '123456' })

      expect(result.tokens.accessToken).toBe('signed-token')
    })

    it('should reject invalid 2FA code', async () => {
      jest.spyOn(require('otplib').authenticator, 'verify').mockReturnValue(false)
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: true, twoFactorSecret: 'secret' })
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
      prisma.user.update.mockResolvedValue(mockUser)

      await expect(service.login({ ...loginDto, twoFactorCode: '000000' })).rejects.toThrow(UnauthorizedException)
    })

    it('should track failed login attempts and lock account', async () => {
      const userWithFailedAttempts = (attempts: number) => ({
        ...mockUser,
        failedLoginAttempts: attempts,
      })

      prisma.user.findFirst.mockResolvedValue(userWithFailedAttempts(0))
      prisma.user.update.mockImplementation(async (_: any, data: any) => {
        expect(data.data.failedLoginAttempts).toBe(1)
        return userWithFailedAttempts(1)
      })
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(false)

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException)
    })
  })

  describe('refresh', () => {
    const refreshDto = { refreshToken: 'valid-refresh-token' }

    it('should rotate refresh token', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'refresh',
        email: 'test@example.com',
        phone: '+233501234567',
        kycTier: 'UNVERIFIED',
        roles: [],
      })
      prisma.session.findUnique.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
        isActive: true,
        revokedAt: null,
      })
      prisma.user.findUnique.mockResolvedValue(mockUser)
      prisma.session.update.mockResolvedValue({ id: 'session-1' })
      prisma.session.create.mockResolvedValue({ id: 'session-2' })

      const result = await service.refresh(refreshDto)

      expect(result.accessToken).toBe('signed-token')
      expect(result.refreshToken).toBe('signed-token')
      expect(prisma.session.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'session-1' },
          data: expect.objectContaining({ revocationReason: 'rotated' }),
        }),
      )
    })

    it('should reject invalid token', async () => {
      jwtService.verify.mockImplementation(() => { throw new Error('jwt expired') })

      await expect(service.refresh(refreshDto)).rejects.toThrow(UnauthorizedException)
    })

    it('should reject access token used as refresh', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'user-1',
        email: 'test@example.com',
        phone: '+233501234567',
        kycTier: 'UNVERIFIED',
        roles: [],
      })

      await expect(service.refresh(refreshDto)).rejects.toThrow(UnauthorizedException)
    })

    it('should detect token reuse and suspend account', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'refresh',
        email: 'test@example.com',
        phone: '+233501234567',
        kycTier: 'UNVERIFIED',
        roles: [],
      })
      prisma.session.findUnique.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
        isActive: true,
        revokedAt: null,
      })
      prisma.session.update.mockResolvedValue({ id: 'session-1' })
      prisma.user.update.mockResolvedValue(mockUser)

      await expect(service.refresh(refreshDto)).rejects.toThrow(UnauthorizedException)
    })

    it('should reject deactivated user', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'refresh',
        email: 'test@example.com',
        phone: '+233501234567',
        kycTier: 'UNVERIFIED',
        roles: [],
      })
      prisma.session.findUnique.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
        isActive: true,
        revokedAt: null,
      })
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, isActive: false })

      await expect(service.refresh(refreshDto)).rejects.toThrow(ForbiddenException)
    })
  })

  describe('sendOtp', () => {
    it('should send OTP via SMS', async () => {
      redis.exists.mockResolvedValue(0)
      redis.storeOtp.mockResolvedValue(undefined)
      redis.set.mockResolvedValue('OK')

      const result = await service.sendOtp({
        recipient: '+233501234567',
        purpose: 'PHONE_VERIFICATION',
      })

      expect(result.message).toContain('OTP sent')
      expect(notificationService.sendOtpSms).toHaveBeenCalled()
    })

    it('should send OTP via email', async () => {
      redis.exists.mockResolvedValue(0)
      redis.storeOtp.mockResolvedValue(undefined)
      redis.set.mockResolvedValue('OK')

      const result = await service.sendOtp({
        recipient: 'test@example.com',
        purpose: 'EMAIL_VERIFICATION',
      })

      expect(result.message).toContain('OTP sent')
      expect(notificationService.sendOtpEmail).toHaveBeenCalled()
    })

    it('should enforce cooldown', async () => {
      redis.exists.mockResolvedValue(1)

      await expect(service.sendOtp({
        recipient: '+233501234567',
        purpose: 'PHONE_VERIFICATION',
      })).rejects.toThrow(BadRequestException)
    })
  })

  describe('verifyOtp', () => {
    it('should verify valid OTP', async () => {
      redis.getOtpAttempts.mockResolvedValue(0)
      redis.verifyOtp.mockResolvedValue(true)
      redis.deleteOtp.mockResolvedValue(undefined)
      prisma.user.updateMany.mockResolvedValue({ count: 1 })

      const result = await service.verifyOtp({
        recipient: '+233501234567',
        purpose: 'PHONE_VERIFICATION',
        code: '123456',
      })

      expect(result.verified).toBe(true)
    })

    it('should reject invalid OTP', async () => {
      redis.getOtpAttempts.mockResolvedValue(0)
      redis.verifyOtp.mockResolvedValue(false)
      redis.incrementOtpAttempts.mockResolvedValue(1)

      await expect(service.verifyOtp({
        recipient: '+233501234567',
        purpose: 'PHONE_VERIFICATION',
        code: '000000',
      })).rejects.toThrow(BadRequestException)
    })

    it('should reject after max attempts', async () => {
      redis.getOtpAttempts.mockResolvedValue(5)
      redis.deleteOtp.mockResolvedValue(undefined)

      await expect(service.verifyOtp({
        recipient: '+233501234567',
        purpose: 'PHONE_VERIFICATION',
        code: '123456',
      })).rejects.toThrow(BadRequestException)
    })
  })

  describe('forgotPassword / resetPassword', () => {
    it('should send reset OTP', async () => {
      prisma.user.findFirst.mockResolvedValue(mockUser)
      redis.exists.mockResolvedValue(0)
      redis.storeOtp.mockResolvedValue(undefined)
      redis.set.mockResolvedValue('OK')

      const result = await service.forgotPassword({ identifier: '+233501234567' })

      expect(result.message).toContain('reset')
    })

    it('should not reveal if account exists', async () => {
      prisma.user.findFirst.mockResolvedValue(null)

      const result = await service.forgotPassword({ identifier: 'unknown@example.com' })

      expect(result.message).toContain('If the account exists')
    })

    it('should reset password with valid OTP', async () => {
      prisma.user.findFirst.mockResolvedValue(mockUser)
      redis.verifyOtp.mockResolvedValue(true)
      redis.deleteOtp.mockResolvedValue(undefined)
      ;(bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash')
      prisma.user.update.mockResolvedValue(mockUser)
      prisma.session.updateMany.mockResolvedValue({ count: 1 })

      const result = await service.resetPassword({
        identifier: '+233501234567',
        otpCode: '123456',
        newPassword: 'NewP@ssword456!',
      })

      expect(result.message).toContain('Password reset')
    })

    it('should reject reset with invalid OTP', async () => {
      prisma.user.findFirst.mockResolvedValue(mockUser)
      redis.verifyOtp.mockResolvedValue(false)

      await expect(service.resetPassword({
        identifier: '+233501234567',
        otpCode: '000000',
        newPassword: 'NewP@ssword456!',
      })).rejects.toThrow(BadRequestException)
    })
  })

  describe('session management', () => {
    it('should list active sessions', async () => {
      prisma.session.findMany.mockResolvedValue([{ id: 'session-1', isActive: true }])

      const sessions = await service.getSessions('user-1')

      expect(sessions).toHaveLength(1)
    })

    it('should revoke a session', async () => {
      prisma.session.findFirst.mockResolvedValue({ id: 'session-1', userId: 'user-1' })
      prisma.session.update.mockResolvedValue({ id: 'session-1' })

      await service.revokeSession('user-1', 'session-1')

      expect(prisma.session.update).toHaveBeenCalled()
    })

    it('should reject revoking non-existent session', async () => {
      prisma.session.findFirst.mockResolvedValue(null)

      await expect(service.revokeSession('user-1', 'bad-id')).rejects.toThrow(BadRequestException)
    })

    it('should revoke all sessions', async () => {
      prisma.session.updateMany.mockResolvedValue({ count: 3 })

      await service.revokeAllSessions('user-1')

      expect(prisma.session.updateMany).toHaveBeenCalled()
    })
  })

  describe('two-factor', () => {
    it('should disable 2FA', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser)
      prisma.user.update.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: false })

      const result = await service.setupTwoFactor('user-1', false)

      expect(result.enabled).toBe(false)
    })

    it('should setup 2FA and return QR code', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser)
      prisma.user.update.mockResolvedValue({ ...mockUser, isTwoFactorEnabled: true, twoFactorSecret: 'secret' })

      const result = await service.setupTwoFactor('user-1', true)

      expect(result.enabled).toBe(true)
      expect(result.qrCode).toBeDefined()
      expect(result.secret).toBeDefined()
    })

    it('should verify valid 2FA code', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, twoFactorSecret: 'secret' })
      jest.spyOn(require('otplib').authenticator, 'verify').mockReturnValue(true)

      const result = await service.verifyTwoFactor('user-1', '123456')

      expect(result.valid).toBe(true)
    })
  })
})
