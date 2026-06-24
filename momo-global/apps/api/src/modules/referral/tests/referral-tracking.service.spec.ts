import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException } from '@nestjs/common'
import { ReferralTrackingService } from '../services/referral-tracking.service'
import { ReferralRewardService } from '../services/referral-reward.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { Prisma } from '@prisma/client'

describe('ReferralTrackingService', () => {
  let service: ReferralTrackingService
  let prisma: any

  const mockUser = {
    id: 'user-1',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+233501234567',
    isActive: true,
    createdAt: new Date(),
    kycTier: 'VERIFIED',
  }

  const mockReferral = {
    id: 'ref-1',
    referrerId: 'referrer-1',
    refereeId: 'user-1',
    code: 'ABC123',
    level: 1,
    status: 'PENDING',
    rewardGiven: false,
    referralLinkId: 'link-1',
    convertedAt: null,
    attributionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
    updatedAt: new Date(),
    referee: mockUser,
    referralRewards: [],
  }

  const mockLink = {
    id: 'link-1',
    userId: 'referrer-1',
    code: 'ABC123',
    label: null,
    isActive: true,
    clicks: 0,
    uniqueClicks: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: { id: 'referrer-1', isActive: true },
  }

  const mockReward = {
    id: 'reward-1',
    userId: 'user-1',
    referralId: 'ref-1',
    type: 'COMMISSION',
    amount: new Prisma.Decimal(500),
    claimedAt: null,
    expiresAt: null,
    createdAt: new Date(),
  }

  const mockPayouts = [
    { id: 'payout-1', userId: 'user-1', amount: new Prisma.Decimal(100), status: 'COMPLETED', createdAt: new Date() },
  ]

  const mockPrisma: Record<string, any> = {
    referralLink: {
      findUnique: jest.fn().mockResolvedValue(mockLink),
    },
    referral: {
      findUnique: jest.fn().mockResolvedValue(null),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([mockReferral]),
      create: jest.fn().mockResolvedValue(mockReferral),
      update: jest.fn().mockResolvedValue(mockReferral),
      count: jest.fn().mockResolvedValue(5),
    },
    referralReward: {
      findMany: jest.fn().mockResolvedValue([mockReward]),
      aggregate: jest.fn().mockResolvedValue({ _sum: { amount: new Prisma.Decimal(200) } }),
    },
    referralPayout: {
      findMany: jest.fn().mockResolvedValue(mockPayouts),
      aggregate: jest.fn().mockResolvedValue({ _sum: { amount: new Prisma.Decimal(100) }, _count: 1 }),
      findFirst: jest.fn().mockResolvedValue({ processedAt: new Date() }),
    },
    referralTier: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'tier-1', name: 'GOLD', level: 3, minReferrals: 20, minVolume: new Prisma.Decimal(5000), multiplier: new Prisma.Decimal(2.0), color: '#FFD700', description: null },
        { id: 'tier-2', name: 'SILVER', level: 2, minReferrals: 10, minVolume: new Prisma.Decimal(1000), multiplier: new Prisma.Decimal(1.5), color: '#C0C0C0', description: null },
        { id: 'tier-3', name: 'BRONZE', level: 1, minReferrals: 0, minVolume: new Prisma.Decimal(0), multiplier: new Prisma.Decimal(1.0), color: '#CD7F32', description: null },
      ]),
    },
    $queryRawUnsafe: jest.fn().mockResolvedValue([{ rank: 5 }]),
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    mockPrisma.referralLink.findUnique.mockResolvedValue(mockLink)
    mockPrisma.referral.findUnique.mockResolvedValue(null)
    mockPrisma.referral.findFirst.mockResolvedValue(null)
    mockPrisma.referral.findMany.mockResolvedValue([mockReferral])

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralTrackingService,
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: ReferralRewardService,
          useValue: { createReward: jest.fn() },
        },
      ],
    }).compile()

    service = module.get<ReferralTrackingService>(ReferralTrackingService)
    prisma = module.get(PrismaService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('registerReferral', () => {
    it('should register a referral', async () => {
      const result = await service.registerReferral('user-1', 'ABC123')
      expect(result).toEqual(mockReferral)
      expect(prisma.referral.create).toHaveBeenCalled()
    })

    it('should throw for self-referral', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue({
        ...mockLink,
        userId: 'user-1',
      })
      await expect(service.registerReferral('user-1', 'ABC123')).rejects.toThrow(BadRequestException)
    })

    it('should throw for invalid code', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue(null)
      await expect(service.registerReferral('user-1', 'INVALID')).rejects.toThrow(BadRequestException)
    })

    it('should throw for duplicate referral', async () => {
      mockPrisma.referral.findUnique.mockResolvedValue(mockReferral)
      await expect(service.registerReferral('user-1', 'ABC123')).rejects.toThrow(BadRequestException)
    })
  })

  describe('confirmReferral', () => {
    it('should update referral status to ACTIVE', async () => {
      mockPrisma.referral.findMany.mockResolvedValue([{ ...mockReferral, status: 'PENDING' }])
      await service.confirmReferral('user-1')
      expect(prisma.referral.update).toHaveBeenCalled()
    })
  })

  describe('getReferrals', () => {
    it('should return paginated referrals', async () => {
      mockPrisma.referral.count.mockResolvedValue(1)
      const result = await service.getReferrals('referrer-1', { page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
    })
  })

  describe('getAllReferrals', () => {
    it('should return direct and indirect referrals', async () => {
      const result = await service.getAllReferrals('referrer-1', { page: 1, limit: 20 })
      expect(result.data.direct).toBeDefined()
      expect(result.data.indirect).toBeDefined()
    })
  })

  describe('getReferralTree', () => {
    it('should return hierarchical tree', async () => {
      const result = await service.getReferralTree('referrer-1')
      expect(Array.isArray(result)).toBe(true)
    })
  })

  describe('getReferralStats', () => {
    it('should return comprehensive stats', async () => {
      mockPrisma.referralReward.findMany.mockResolvedValue([mockReward])
      const result = await service.getReferralStats('referrer-1')
      expect(result.totalReferrals).toBe(1)
      expect(result.totalEarnings).toBe(500)
      expect(result.currentTier).toBeDefined()
    })
  })

  describe('getCurrentTier', () => {
    it('should return BRONZE for moderate referrals and volume', async () => {
      mockPrisma.referral.count.mockResolvedValue(5)
      const result = await service.getCurrentTier('user-1')
      expect(result).toBeDefined()
      expect(result!.name).toBe('BRONZE')
    })

    it('should return lowest tier for new users', async () => {
      mockPrisma.referral.count.mockResolvedValue(0)
      mockPrisma.referralReward.aggregate.mockResolvedValue({ _sum: { amount: new Prisma.Decimal(0) } })
      const result = await service.getCurrentTier('user-1')
      expect(result).toBeDefined()
      expect(result!.name).toBe('BRONZE')
    })
  })

  describe('getRank', () => {
    it('should return leaderboard rank', async () => {
      const result = await service.getRank('user-1')
      expect(result).toBe(5)
    })

    it('should return null when no data', async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([])
      const result = await service.getRank('user-1')
      expect(result).toBeNull()
    })
  })
})
