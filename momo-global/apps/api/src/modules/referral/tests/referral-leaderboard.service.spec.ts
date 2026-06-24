import { Test, TestingModule } from '@nestjs/testing'
import { ReferralLeaderboardService } from '../services/referral-leaderboard.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('ReferralLeaderboardService', () => {
  let service: ReferralLeaderboardService
  let prisma: any

  const mockRow = {
    id: 'user-1',
    first_name: 'John',
    last_name: 'Doe',
    total_referrals: '15',
    converted_referrals: '10',
    total_earnings: '5000.00',
    tier_name: 'GOLD',
    color: '#FFD700',
  }

  const mockTier = {
    id: 'tier-1',
    name: 'GOLD',
    level: 3,
    minReferrals: 20,
    minVolume: 5000,
    multiplier: 2.0,
    color: '#FFD700',
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockPrisma = {
    $queryRawUnsafe: jest.fn().mockResolvedValue([mockRow]),
    referralTier: {
      findMany: jest.fn().mockResolvedValue([mockTier, { ...mockTier, id: 'tier-2', name: 'SILVER', level: 2, minReferrals: 10, minVolume: 1000, multiplier: 1.5, color: '#C0C0C0' }]),
      create: jest.fn().mockResolvedValue(mockTier),
      update: jest.fn().mockResolvedValue(mockTier),
      delete: jest.fn().mockResolvedValue(mockTier),
    },
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralLeaderboardService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<ReferralLeaderboardService>(ReferralLeaderboardService)
    prisma = module.get(PrismaService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('getLeaderboard', () => {
    it('should return leaderboard entries', async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([mockRow])
        .mockResolvedValueOnce([{ total: '1' }])

      const result = await service.getLeaderboard({ limit: 20, offset: 0, period: 'all-time' })
      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
      expect(result.data[0].rank).toBe(1)
      expect(result.data[0].tierName).toBe('GOLD')
    })

    it('should filter by period', async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([mockRow])
        .mockResolvedValueOnce([{ total: '1' }])

      const result = await service.getLeaderboard({ limit: 10, offset: 0, period: 'this-month' })
      expect(result.data).toHaveLength(1)
    })

    it('should return empty when no data', async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ total: '0' }])

      const result = await service.getLeaderboard({ limit: 20, offset: 0 })
      expect(result.data).toHaveLength(0)
      expect(result.meta.total).toBe(0)
    })
  })

  describe('getMyRank', () => {
    it('should return user rank and entry', async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([{ rank: 3 }])
        .mockResolvedValueOnce([mockRow])

      const result = await service.getMyRank('user-1')
      expect(result.rank).toBe(3)
      expect(result.entry).toBeDefined()
      expect(result.entry!.firstName).toBe('John')
    })

    it('should return null when user not ranked', async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([])
      const result = await service.getMyRank('user-1')
      expect(result.rank).toBeNull()
      expect(result.entry).toBeNull()
    })
  })

  describe('getTopReferrers', () => {
    it('should return top 10 referrers', async () => {
      mockPrisma.$queryRawUnsafe
        .mockResolvedValueOnce([mockRow])
        .mockResolvedValueOnce([{ total: '1' }])

      const result = await service.getTopReferrers(10)
      expect(result).toHaveLength(1)
    })
  })

  describe('getTiers', () => {
    it('should return all tiers ordered by level', async () => {
      const result = await service.getTiers()
      expect(result).toHaveLength(2)
    })
  })

  describe('createTier', () => {
    it('should create a new tier', async () => {
      const result = await service.createTier({
        name: 'PLATINUM',
        level: 4,
        minReferrals: 50,
        minVolume: 50000,
        multiplier: 3.0,
        color: '#E5E4E2',
        description: 'Top tier',
      })
      expect(result).toBeDefined()
      expect(prisma.referralTier.create).toHaveBeenCalled()
    })
  })

  describe('updateTier', () => {
    it('should update a tier', async () => {
      const result = await service.updateTier('tier-1', { multiplier: 2.5 })
      expect(result).toBeDefined()
    })
  })

  describe('deleteTier', () => {
    it('should delete a tier', async () => {
      const result = await service.deleteTier('tier-1')
      expect(result).toBeDefined()
    })
  })
})
