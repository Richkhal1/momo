import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ReferralPayoutService } from '../services/referral-payout.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { Prisma } from '@prisma/client'

describe('ReferralPayoutService', () => {
  let service: ReferralPayoutService
  let prisma: any

  const mockWallet = {
    id: 'wallet-1',
    userId: 'user-1',
    balance: new Prisma.Decimal(1000),
    holdBalance: new Prisma.Decimal(0),
    lastActivityAt: new Date(),
  }

  const mockPayout = {
    id: 'payout-1',
    userId: 'user-1',
    amount: new Prisma.Decimal(100),
    currency: 'GHS',
    status: 'PENDING',
    periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    periodEnd: new Date(),
    approvedBy: null,
    approvedAt: null,
    processedAt: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: [],
  }

  const mockUnclaimedRewards = [
    { id: 'reward-1', userId: 'user-1', referralId: 'ref-1', amount: new Prisma.Decimal(50) },
    { id: 'reward-2', userId: 'user-1', referralId: 'ref-1', amount: new Prisma.Decimal(50) },
  ]

  const mockPrisma: Record<string, any> = {
    referralPayout: {
      create: jest.fn().mockResolvedValue(mockPayout),
      findUnique: jest.fn().mockResolvedValue(mockPayout),
      findFirst: jest.fn().mockResolvedValue({ processedAt: new Date() }),
      findMany: jest.fn().mockResolvedValue([mockPayout]),
      update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ ...mockPayout, ...data })),
      count: jest.fn().mockResolvedValue(1),
      aggregate: jest.fn()
        .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(50) }, _count: 2 })
        .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(500) }, _count: 5 })
        .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(0) }, _count: 0 }),
    },
    referralReward: {
      findMany: jest.fn().mockResolvedValue(mockUnclaimedRewards),
      aggregate: jest.fn().mockResolvedValue({ _sum: { amount: new Prisma.Decimal(100) } }),
      updateMany: jest.fn().mockResolvedValue({ count: 2 }),
    },
    referralPayoutItem: {
      create: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue({ count: 2 }),
    },
    wallet: {
      findUnique: jest.fn().mockResolvedValue(mockWallet),
      update: jest.fn().mockResolvedValue({ ...mockWallet, balance: new Prisma.Decimal(1100) }),
    },
    transaction: {
      create: jest.fn().mockResolvedValue({ id: 'txn-1', reference: 'PAYOUT-TEST-REF' }),
    },
    ledgerEntry: {
      create: jest.fn().mockResolvedValue({}),
    },
    $transaction: jest.fn(async (arg: any) => {
      if (typeof arg === 'function') return arg(mockPrisma)
      if (Array.isArray(arg)) return Promise.all(arg)
      return arg
    }),
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    mockPrisma.referralPayout.findUnique.mockResolvedValue(mockPayout)
    mockPrisma.referralReward.aggregate.mockResolvedValue({ _sum: { amount: new Prisma.Decimal(100) } })
    mockPrisma.referralPayout.aggregate
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(50) }, _count: 2 })
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(500) }, _count: 5 })
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(0) }, _count: 0 })

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralPayoutService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<ReferralPayoutService>(ReferralPayoutService)
    prisma = module.get(PrismaService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('requestPayout', () => {
    it('should request a payout', async () => {
      const result = await service.requestPayout('user-1')
      expect(result).toEqual(mockPayout)
      expect(prisma.referralPayout.create).toHaveBeenCalled()
    })

    it('should request a partial payout', async () => {
      const result = await service.requestPayout('user-1', { amount: 50 })
      expect(result).toBeDefined()
    })

    it('should throw for amount below minimum', async () => {
      mockPrisma.referralReward.aggregate.mockResolvedValue({ _sum: { amount: new Prisma.Decimal(5) } })
      await expect(service.requestPayout('user-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('getPayouts', () => {
    it('should return paginated payouts', async () => {
      const result = await service.getPayouts('user-1', { page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
    })
  })

  describe('approvePayout', () => {
    it('should approve a pending payout', async () => {
      const result = await service.approvePayout('payout-1', 'admin-1')
      expect(result.status).toBe('PROCESSING')
      expect(result.approvedBy).toBe('admin-1')
    })

    it('should throw for non-pending payout', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue({ ...mockPayout, status: 'COMPLETED' })
      await expect(service.approvePayout('payout-1', 'admin-1')).rejects.toThrow(BadRequestException)
    })

    it('should throw if payout not found', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue(null)
      await expect(service.approvePayout('invalid', 'admin-1')).rejects.toThrow(NotFoundException)
    })
  })

  describe('processPayout', () => {
    it('should process an approved payout', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue({
        ...mockPayout,
        status: 'PROCESSING',
        user: { wallet: mockWallet },
      })
      const result = await service.processPayout('payout-1')
      expect(result.processed).toBe(true)
    })

    it('should throw for non-processing payout', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue({
        ...mockPayout,
        status: 'PENDING',
        user: { wallet: mockWallet },
      })
      await expect(service.processPayout('payout-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('rejectPayout', () => {
    it('should reject a pending payout', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue({
        ...mockPayout,
        items: [],
      })
      const result = await service.rejectPayout('payout-1', 'admin-1', 'Insufficient funds')
      expect(result.rejected).toBe(true)
    })

    it('should restore unclaimed rewards on rejection', async () => {
      mockPrisma.referralPayout.findUnique.mockResolvedValue({
        ...mockPayout,
        items: mockUnclaimedRewards.map((r) => ({ rewardId: r.id })),
      })
      const result = await service.rejectPayout('payout-1', 'admin-1', 'Rejected')
      expect(result.rejected).toBe(true)
    })
  })

  describe('getPayoutSummary', () => {
    it('should return payout summary', async () => {
      const result = await service.getPayoutSummary('user-1')
      expect(result.totalPending).toBe(50)
      expect(result.totalPaid).toBe(500)
      expect(result.availableForPayout).toBe(100)
    })
  })

  describe('getAllPayouts', () => {
    it('should return all payouts with user info', async () => {
      mockPrisma.referralPayout.findMany.mockResolvedValue([{
        ...mockPayout,
        user: { id: 'user-1', firstName: 'John', lastName: 'Doe', email: 'john@test.com', phone: '+233501234567' },
        items: [],
      }])
      const result = await service.getAllPayouts({ page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
    })
  })
})
