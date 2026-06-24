import { TransactionBalanceService } from '../services/transaction-balance.service'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { Decimal } from '@prisma/client/runtime/library'

describe('TransactionBalanceService', () => {
  let service: TransactionBalanceService
  let prisma: any

  const mockWallet = {
    balance: new Decimal(1000),
    holdBalance: new Decimal(200),
    currency: 'GHS',
    dailyLimit: new Decimal(50000),
    monthlyLimit: new Decimal(500000),
    dailyVolume: new Decimal(1000),
    monthlyVolume: new Decimal(5000),
  }

  beforeEach(async () => {
    prisma = {
      wallet: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionBalanceService,
        { provide: PrismaService, useValue: prisma },
        { provide: ConfigService, useValue: new ConfigService({}) },
      ],
    }).compile()

    service = module.get<TransactionBalanceService>(TransactionBalanceService)
  })

  describe('verify', () => {
    it('should return sufficient for affordable amount', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockWallet)

      const result = await service.verify('wallet-1', 500, 'GHS', 'WITHDRAWAL')

      expect(result.sufficient).toBe(true)
      expect(result.availableBalance).toBe(800)
      expect(result.requiredAmount).toBe(500)
    })

    it('should return insufficient for unaffordable amount', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockWallet)

      const result = await service.verify('wallet-1', 5000, 'GHS', 'WITHDRAWAL')

      expect(result.sufficient).toBe(false)
    })

    it('should detect daily limit exceed', async () => {
      prisma.wallet.findUnique.mockResolvedValue({
        ...mockWallet,
        dailyVolume: new Decimal(49000),
      })

      const result = await service.verify('wallet-1', 2000, 'GHS', 'WITHDRAWAL')

      expect(result.sufficient).toBe(false)
      expect(result.wouldExceedDailyLimit).toBe(true)
      expect(result.dailyRemaining).toBe(0)
    })

    it('should detect monthly limit exceed', async () => {
      prisma.wallet.findUnique.mockResolvedValue({
        ...mockWallet,
        monthlyVolume: new Decimal(499000),
      })

      const result = await service.verify('wallet-1', 2000, 'GHS', 'WITHDRAWAL')

      expect(result.sufficient).toBe(false)
      expect(result.wouldExceedMonthlyLimit).toBe(true)
      expect(result.monthlyRemaining).toBe(0)
    })

    it('should not check limits for deposits', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockWallet)

      const result = await service.verify('wallet-1', 100000, 'GHS', 'DEPOSIT')

      expect(result.wouldExceedDailyLimit).toBe(false)
      expect(result.wouldExceedMonthlyLimit).toBe(false)
    })

    it('should throw for missing wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)

      await expect(service.verify('wallet-1', 100, 'GHS', 'DEPOSIT')).rejects.toThrow('Wallet wallet-1 not found')
    })
  })

  describe('reserve / release / deduct', () => {
    it('should increase hold balance', async () => {
      prisma.wallet.update.mockResolvedValue({})

      await service.reserve('wallet-1', 500)

      expect(prisma.wallet.update).toHaveBeenCalledWith({
        where: { id: 'wallet-1' },
        data: { holdBalance: { increment: 500 } },
      })
    })

    it('should decrease hold balance on release', async () => {
      prisma.wallet.update.mockResolvedValue({})

      await service.release('wallet-1', 200)

      expect(prisma.wallet.update).toHaveBeenCalledWith({
        where: { id: 'wallet-1' },
        data: { holdBalance: { decrement: 200 } },
      })
    })

    it('should deduct balance and update volumes', async () => {
      prisma.wallet.update.mockResolvedValue({})

      await service.deduct('wallet-1', 300)

      expect(prisma.wallet.update).toHaveBeenCalledWith({
        where: { id: 'wallet-1' },
        data: expect.objectContaining({
          balance: { decrement: 300 },
          holdBalance: { decrement: 300 },
          dailyVolume: { increment: 300 },
          monthlyVolume: { increment: 300 },
          lastActivityAt: expect.any(Date),
        }),
      })
    })
  })
})
