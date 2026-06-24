import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException } from '@nestjs/common'
import { ReferralRewardService } from '../services/referral-reward.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { Prisma } from '@prisma/client'

describe('ReferralRewardService', () => {
  let service: ReferralRewardService
  let prisma: any

  const mockReward = {
    id: 'reward-1',
    userId: 'user-1',
    referralId: 'ref-1',
    type: 'COMMISSION',
    amount: new Prisma.Decimal(50),
    currency: 'GHS',
    description: 'Test reward',
    claimedAt: null,
    expiresAt: null,
    createdAt: new Date(),
  }

  const mockPrisma = {
    referralReward: {
      create: jest.fn().mockResolvedValue(mockReward),
      findFirst: jest.fn().mockResolvedValue(mockReward),
      findMany: jest.fn().mockResolvedValue([mockReward]),
      update: jest.fn().mockResolvedValue({ ...mockReward, claimedAt: new Date() }),
      updateMany: jest.fn().mockResolvedValue({ count: 3 }),
      count: jest.fn().mockResolvedValue(5),
      aggregate: jest.fn().mockResolvedValue({ _sum: { amount: new Prisma.Decimal(500) } }),
    },
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralRewardService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<ReferralRewardService>(ReferralRewardService)
    prisma = module.get(PrismaService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('createReward', () => {
    it('should create a reward', async () => {
      const result = await service.createReward('user-1', 'ref-1', 'COMMISSION', 50, 'Test reward', 90)
      expect(result).toEqual(mockReward)
      expect(prisma.referralReward.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-1',
            referralId: 'ref-1',
            type: 'COMMISSION',
          }),
        }),
      )
    })

    it('should create a reward without expiry', async () => {
      const result = await service.createReward('user-1', 'ref-1', 'BONUS', 100)
      expect(result).toBeDefined()
    })
  })

  describe('claimReward', () => {
    it('should claim an unclaimed reward', async () => {
      const result = await service.claimReward('reward-1', 'user-1')
      expect(result.claimedAt).toBeDefined()
    })

    it('should throw for non-existent reward', async () => {
      mockPrisma.referralReward.findFirst.mockResolvedValue(null)
      await expect(service.claimReward('invalid', 'user-1')).rejects.toThrow(NotFoundException)
    })

    it('should throw for already claimed reward', async () => {
      mockPrisma.referralReward.findFirst.mockResolvedValue({
        ...mockReward,
        claimedAt: new Date(),
      })
      await expect(service.claimReward('reward-1', 'user-1')).rejects.toThrow()
    })

    it('should throw for expired reward', async () => {
      mockPrisma.referralReward.findFirst.mockResolvedValue({
        ...mockReward,
        expiresAt: new Date('2020-01-01'),
      })
      await expect(service.claimReward('reward-1', 'user-1')).rejects.toThrow()
    })
  })

  describe('getRewards', () => {
    it('should return paginated rewards', async () => {
      const result = await service.getRewards('user-1', { page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(5)
    })

    it('should filter by type', async () => {
      const result = await service.getRewards('user-1', { type: 'COMMISSION', page: 1, limit: 20 })
      expect(result.data).toBeDefined()
    })
  })

  describe('getUnclaimedRewards', () => {
    it('should return count of unclaimed rewards', async () => {
      const result = await service.getUnclaimedRewards('user-1')
      expect(result).toBe(5)
    })
  })

  describe('expireOverdueRewards', () => {
    it('should expire overdue rewards', async () => {
      const result = await service.expireOverdueRewards()
      expect(result).toBe(3)
    })
  })
})
