import { Test, TestingModule } from '@nestjs/testing'
import { UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtStrategy } from '../strategies/jwt.strategy'
import { PrismaService } from '../../../prisma/prisma.service'

describe('JwtStrategy', () => {
  let strategy: JwtStrategy
  let prisma: any

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
      },
    }

    const mockConfigService = {
      get: jest.fn((key: string, defaultValue?: any) => {
        const config: Record<string, any> = {
          'auth.jwt.secret': 'test-secret',
          'auth.jwt.issuer': 'momo-global',
          'auth.jwt.audience': 'momo-global-api',
        }
        return config[key] ?? defaultValue
      }),
    }

    strategy = new JwtStrategy(mockConfigService as any, prisma as any)
  })

  it('should validate and return payload for active user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', isActive: true, deletedAt: null })

    const payload = { sub: 'user-1', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'UNVERIFIED' }
    const result = await strategy.validate(payload)

    expect(result).toEqual(payload)
  })

  it('should throw for inactive user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', isActive: false, deletedAt: null })

    const payload = { sub: 'user-1', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'UNVERIFIED' }

    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
  })

  it('should throw for deleted user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', isActive: true, deletedAt: new Date() })

    const payload = { sub: 'user-1', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'UNVERIFIED' }

    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
  })

  it('should throw for non-existent user', async () => {
    prisma.user.findUnique.mockResolvedValue(null)

    const payload = { sub: 'nonexistent', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'UNVERIFIED' }

    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
  })
})
