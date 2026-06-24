import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException } from '@nestjs/common'
import { AdminFraudService } from '../services/admin-fraud.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { FraudAction, FraudCheckType } from '@prisma/client'

describe('AdminFraudService', () => {
  let service: AdminFraudService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      fraudFlag: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      fraudRule: { findMany: jest.fn(), create: jest.fn(), update: jest.fn(), findUniqueOrThrow: jest.fn(), delete: jest.fn(), groupBy: jest.fn() },
      transaction: { update: jest.fn() },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminFraudService, { provide: PrismaService, useValue: prisma }],
    }).compile()
    service = module.get<AdminFraudService>(AdminFraudService)
  })

  describe('listFlags', () => {
    it('should return paginated fraud flags', async () => {
      prisma.fraudFlag.findMany.mockResolvedValue([{ id: 'flag-1', transaction: { user: {}, fraudChecks: [] } }])
      prisma.fraudFlag.count.mockResolvedValue(1)
      const result = await service.listFlags({})
      expect(result.data).toHaveLength(1)
    })

    it('should filter unresolved flags', async () => {
      prisma.fraudFlag.findMany.mockResolvedValue([])
      prisma.fraudFlag.count.mockResolvedValue(0)
      await service.listFlags({ resolved: false })
      expect(prisma.fraudFlag.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ resolvedAt: null }) }),
      )
    })
  })

  describe('resolveFlag', () => {
    it('should throw if flag not found', async () => {
      prisma.fraudFlag.findUnique.mockResolvedValue(null)
      await expect(service.resolveFlag('bad-id', 'resolved', 'admin-1')).rejects.toThrow(NotFoundException)
    })

    it('should resolve flag and update transaction', async () => {
      prisma.fraudFlag.findUnique.mockResolvedValue({ id: 'flag-1', transactionId: 'tx-1' })
      prisma.fraudFlag.update.mockResolvedValue({ id: 'flag-1', resolvedAt: new Date() })
      prisma.transaction.update.mockResolvedValue({})
      const result = await service.resolveFlag('flag-1', 'False positive', 'admin-1')
      expect(result.resolvedAt).toBeDefined()
    })
  })

  describe('createRule', () => {
    it('should create a fraud rule', async () => {
      prisma.fraudRule.create.mockResolvedValue({ id: 'rule-1', name: 'High Amount' })
      const result = await service.createRule({
        name: 'High Amount', checkType: FraudCheckType.AMOUNT_THRESHOLD,
        parameters: { maxAmount: 10000 }, action: FraudAction.FLAG, priority: 1,
      })
      expect(result.id).toBe('rule-1')
    })
  })

  describe('getStats', () => {
    it('should return fraud statistics', async () => {
      prisma.fraudFlag.count.mockResolvedValueOnce(50).mockResolvedValueOnce(10).mockResolvedValueOnce(3)
      prisma.fraudRule.groupBy.mockResolvedValue([{ checkType: FraudCheckType.VELOCITY, _count: { id: 2 } }])
      const result = await service.getStats()
      expect(result.totalFlags).toBe(50)
      expect(result.unresolvedFlags).toBe(10)
      expect(result.triggeredToday).toBe(3)
    })
  })
})
