import { Test, TestingModule } from '@nestjs/testing'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { AuthController } from '../auth.controller'
import { AuthService } from '../auth.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { RedisService } from '../../../redis/redis.service'
import { NotificationService } from '../../../common/services/notification.service'

describe('AuthController', () => {
  let controller: AuthController
  let authService: any

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
    sendOtp: jest.fn(),
    verifyOtp: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    setupTwoFactor: jest.fn(),
    verifyTwoFactor: jest.fn(),
    getSessions: jest.fn(),
    revokeSession: jest.fn(),
    revokeAllSessions: jest.fn(),
  }

  const mockPrisma = {}
  const mockRedis = {}
  const mockJwtService = {}
  const mockConfigService = { get: jest.fn() }
  const mockNotificationService = {}

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    }).compile()

    controller = module.get<AuthController>(AuthController)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('POST /auth/register', () => {
    it('should call authService.register', async () => {
      const dto = { firstName: 'John', lastName: 'Doe', phone: '+233501234567', password: 'P@ssword123!' }
      mockAuthService.register.mockResolvedValue({ id: 'user-1', message: 'success' })

      const result = await controller.register(dto)

      expect(mockAuthService.register).toHaveBeenCalledWith(dto)
      expect(result.id).toBe('user-1')
    })
  })

  describe('POST /auth/login', () => {
    it('should call authService.login with device info', async () => {
      const dto = { identifier: '+233501234567', password: 'P@ssword123!', device: { deviceType: 'mobile' } }
      mockAuthService.login.mockResolvedValue({ user: { id: 'user-1' }, tokens: { accessToken: 'x' } })

      const result = await controller.login(dto)

      expect(mockAuthService.login).toHaveBeenCalledWith(dto, dto.device)
      expect(result.tokens.accessToken).toBe('x')
    })
  })

  describe('POST /auth/refresh', () => {
    it('should call authService.refresh', async () => {
      const dto = { refreshToken: 'rotating-token' }
      mockAuthService.refresh.mockResolvedValue({ accessToken: 'new', refreshToken: 'new-r', expiresIn: 900 })

      const result = await controller.refresh(dto)

      expect(mockAuthService.refresh).toHaveBeenCalledWith(dto)
      expect(result.accessToken).toBe('new')
    })
  })

  describe('POST /auth/logout', () => {
    it('should call authService.logout', async () => {
      const dto = { refreshToken: 'token-to-revoke' }
      mockAuthService.logout.mockResolvedValue(undefined)

      await controller.logout(dto)

      expect(mockAuthService.logout).toHaveBeenCalledWith('token-to-revoke')
    })
  })

  describe('POST /auth/otp/send', () => {
    it('should call authService.sendOtp', async () => {
      const dto = { recipient: '+233501234567', purpose: 'PHONE_VERIFICATION' }
      mockAuthService.sendOtp.mockResolvedValue({ message: 'OTP sent' })

      const result = await controller.sendOtp(dto)

      expect(mockAuthService.sendOtp).toHaveBeenCalledWith(dto)
    })
  })

  describe('POST /auth/otp/verify', () => {
    it('should call authService.verifyOtp', async () => {
      const dto = { recipient: '+233501234567', purpose: 'PHONE_VERIFICATION', code: '123456' }
      mockAuthService.verifyOtp.mockResolvedValue({ verified: true, message: 'OK' })

      const result = await controller.verifyOtp(dto)

      expect(mockAuthService.verifyOtp).toHaveBeenCalledWith(dto)
      expect(result.verified).toBe(true)
    })
  })

  describe('POST /auth/forgot-password', () => {
    it('should call authService.forgotPassword', async () => {
      const dto = { identifier: '+233501234567' }
      mockAuthService.forgotPassword.mockResolvedValue({ message: 'reset sent', purpose: 'PASSWORD_RESET' })

      const result = await controller.forgotPassword(dto)

      expect(mockAuthService.forgotPassword).toHaveBeenCalledWith(dto)
    })
  })

  describe('POST /auth/reset-password', () => {
    it('should call authService.resetPassword', async () => {
      const dto = { identifier: '+233501234567', otpCode: '123456', newPassword: 'NewP@ssword456!' }
      mockAuthService.resetPassword.mockResolvedValue({ message: 'Password reset' })

      const result = await controller.resetPassword(dto)

      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(dto)
    })
  })

  describe('POST /auth/2fa/setup', () => {
    it('should call authService.setupTwoFactor', async () => {
      mockAuthService.setupTwoFactor.mockResolvedValue({ enabled: true, qrCode: 'data:image/png;base64,...' })

      const result = await controller.setupTwoFactor({ sub: 'user-1' } as any, { enable: true })

      expect(mockAuthService.setupTwoFactor).toHaveBeenCalledWith('user-1', true)
      expect(result.enabled).toBe(true)
    })
  })

  describe('GET /auth/sessions', () => {
    it('should list sessions', async () => {
      mockAuthService.getSessions.mockResolvedValue([{ id: 'session-1' }])

      const result = await controller.getSessions({ sub: 'user-1' } as any)

      expect(mockAuthService.getSessions).toHaveBeenCalledWith('user-1')
    })
  })

  describe('DELETE /auth/sessions/:sessionId', () => {
    it('should revoke specific session', async () => {
      mockAuthService.revokeSession.mockResolvedValue(undefined)

      await controller.revokeSession({ sub: 'user-1' } as any, 'session-1')

      expect(mockAuthService.revokeSession).toHaveBeenCalledWith('user-1', 'session-1')
    })
  })

  describe('DELETE /auth/sessions', () => {
    it('should revoke all sessions', async () => {
      mockAuthService.revokeAllSessions.mockResolvedValue(undefined)

      await controller.revokeAllSessions({ sub: 'user-1' } as any)

      expect(mockAuthService.revokeAllSessions).toHaveBeenCalledWith('user-1')
    })
  })

  describe('GET /auth/me', () => {
    it('should return current user payload', async () => {
      const payload = { sub: 'user-1', email: 'test@example.com', roles: [] }

      const result = await controller.getProfile(payload as any)

      expect(result).toEqual(payload)
    })
  })
})
