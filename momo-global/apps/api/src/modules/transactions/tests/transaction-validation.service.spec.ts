import { TransactionValidationService } from '../services/transaction-validation.service'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'

describe('TransactionValidationService', () => {
  let service: TransactionValidationService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn() },
      transaction: { findUnique: jest.fn() },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionValidationService,
        { provide: PrismaService, useValue: prisma },
        { provide: ConfigService, useValue: new ConfigService({ 'transaction.minAmount': 0.01, 'transaction.maxAmount': 999999.99 }) },
      ],
    }).compile()

    service = module.get<TransactionValidationService>(TransactionValidationService)
  })

  describe('validate', () => {
    it('should pass valid transaction', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: true, kycTier: 'VERIFIED', lockedUntil: null })
      prisma.transaction.findUnique.mockResolvedValue(null)

      const result = await service.validate('user-1', 'DEPOSIT', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should reject zero amount', async () => {
      const result = await service.validate('user-1', 'DEPOSIT', 0, 'GHS', 'ref-001')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Amount must be positive')
    })

    it('should reject inactive user', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: false, kycTier: 'VERIFIED', lockedUntil: null })

      const result = await service.validate('user-1', 'DEPOSIT', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('User account is inactive')
    })

    it('should reject locked user', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: true, kycTier: 'VERIFIED', lockedUntil: new Date(Date.now() + 3600000) })

      const result = await service.validate('user-1', 'DEPOSIT', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('User account is temporarily locked')
    })

    it('should reject duplicate reference', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: true, kycTier: 'VERIFIED', lockedUntil: null })
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-1', status: 'SUCCESS' })

      const result = await service.validate('user-1', 'DEPOSIT', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Duplicate reference — transaction already exists')
    })

    it('should warn for pending reference', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: true, kycTier: 'VERIFIED', lockedUntil: null })
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-1', status: 'PENDING' })

      const result = await service.validate('user-1', 'DEPOSIT', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(true)
      expect(result.warnings).toContain('Transaction already pending')
    })

    it('should warn for unverified KYC large amount', async () => {
      prisma.user.findUnique.mockResolvedValue({ isActive: true, kycTier: 'UNVERIFIED', lockedUntil: null })
      prisma.transaction.findUnique.mockResolvedValue(null)

      const result = await service.validate('user-1', 'DEPOSIT', 500, 'GHS', 'ref-001')
      expect(result.valid).toBe(true)
      expect(result.warnings).toHaveLength(1)
    })

    it('should reject invalid type', async () => {
      const result = await service.validate('user-1', 'INVALID', 100, 'GHS', 'ref-001')
      expect(result.valid).toBe(false)
    })
  })

  describe('validateWallet', () => {
    it('should pass active wallet', async () => {
      prisma.wallet = { findUnique: jest.fn().mockResolvedValue({ isActive: true }) }

      const result = await service.validateWallet('wallet-1')
      expect(result.valid).toBe(true)
    })

    it('should reject inactive wallet', async () => {
      prisma.wallet = { findUnique: jest.fn().mockResolvedValue({ isActive: false }) }

      const result = await service.validateWallet('wallet-1')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Wallet is inactive')
    })

    it('should reject missing wallet', async () => {
      prisma.wallet = { findUnique: jest.fn().mockResolvedValue(null) }

      const result = await service.validateWallet('wallet-1')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Wallet not found')
    })
  })
})
