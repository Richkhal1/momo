import { Test, TestingModule } from '@nestjs/testing'
import { AdminDashboardService } from '../services/admin-dashboard.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionStatus, CardStatus } from '@prisma/client'

describe('AdminDashboardService', () => {
  let service: AdminDashboardService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      user: { count: jest.fn() },
      session: { count: jest.fn() },
      transaction: { count: jest.fn(), aggregate: jest.fn(), findMany: jest.fn() },
      virtualCard: { count: jest.fn() },
      wallet: { count: jest.fn(), aggregate: jest.fn() },
      supportTicket: { count: jest.fn() },
      fraudFlag: { count: jest.fn() },
      notificationDelivery: { count: jest.fn() },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminDashboardService, { provide: PrismaService, useValue: prisma }],
    }).compile()
    service = module.get<AdminDashboardService>(AdminDashboardService)
  })

  describe('getMetrics', () => {
    it('should return aggregated metrics', async () => {
      prisma.user.count.mockResolvedValueOnce(100).mockResolvedValueOnce(5).mockResolvedValueOnce(30)
      prisma.session.count.mockResolvedValue(40)
      prisma.transaction.count.mockResolvedValueOnce(1000).mockResolvedValueOnce(10).mockResolvedValueOnce(800)
      prisma.transaction.aggregate
        .mockResolvedValueOnce({ _sum: { amount: 500000 } })
        .mockResolvedValueOnce({ _sum: { amount: 15000 } })
        .mockResolvedValueOnce({ _sum: { feeAmount: 750 } })
      prisma.virtualCard.count.mockResolvedValueOnce(200).mockResolvedValueOnce(150)
      prisma.wallet.count.mockResolvedValue(90)
      prisma.wallet.aggregate.mockResolvedValue({ _sum: { balance: 250000 } })
      prisma.supportTicket.count.mockResolvedValue(12)
      prisma.fraudFlag.count.mockResolvedValue(5)
      prisma.transaction.count.mockResolvedValueOnce(3)

      const result = await service.getMetrics()
      expect(result.users.total).toBe(100)
      expect(result.users.newToday).toBe(5)
      expect(result.transactions.total).toBe(1000)
      expect(result.transactions.todayFees).toBe(750)
      expect(result.cards.total).toBe(200)
      expect(result.cards.active).toBe(150)
      expect(result.support.openTickets).toBe(12)
      expect(result.fraud.pendingFlags).toBe(5)
    })
  })

  describe('getRevenueSummary', () => {
    it('should return revenue grouped by day', async () => {
      const now = new Date()
      prisma.transaction.findMany.mockResolvedValue([
        { feeAmount: 100, createdAt: now, type: 'DEPOSIT' },
        { feeAmount: 50, createdAt: now, type: 'WITHDRAWAL' },
      ])
      const result = await service.getRevenueSummary(7)
      expect(result.totalFees).toBe(150)
      expect(result.days).toBe(7)
    })
  })

  describe('getSystemHealth', () => {
    it('should return healthy status when all clear', async () => {
      prisma.transaction.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0)
      prisma.notificationDelivery.count.mockResolvedValue(0)
      const result = await service.getSystemHealth()
      expect(result.status).toBe('healthy')
    })
  })
})
