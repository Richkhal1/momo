import { Test, TestingModule } from '@nestjs/testing'
import { RevenueAnalyticsService } from '../services/revenue-analytics.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('RevenueAnalyticsService', () => {
  let service: RevenueAnalyticsService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      transaction: {
        groupBy: jest.fn(),
        aggregate: jest.fn(),
      },
      dailyMetric: {
        findMany: jest.fn(),
      },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RevenueAnalyticsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = module.get<RevenueAnalyticsService>(RevenueAnalyticsService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('getRevenueSummary', () => {
    it('should return revenue summary with breakdown', async () => {
      prisma.transaction.groupBy.mockResolvedValue([
        { type: 'DEPOSIT', _sum: { feeAmount: 500, amount: 50000 }, _count: 10 },
        { type: 'WITHDRAWAL', _sum: { feeAmount: 100, amount: 10000 }, _count: 5 },
        { type: 'CARD_TOPUP', _sum: { feeAmount: 50, amount: 5000 }, _count: 3 },
      ])

      const result = await service.getRevenueSummary('2026-06-01', '2026-06-30')

      expect(result.totalRevenue).toBe(650)
      expect(result.totalVolume).toBe(65000)
      expect(result.totalTransactions).toBe(18)
      expect(result.breakdown).toHaveLength(3)
    })

    it('should calculate revenue percentages correctly', async () => {
      prisma.transaction.groupBy.mockResolvedValue([
        { type: 'DEPOSIT', _sum: { feeAmount: 300, amount: 30000 }, _count: 6 },
        { type: 'WITHDRAWAL', _sum: { feeAmount: 100, amount: 10000 }, _count: 2 },
      ])

      const result = await service.getRevenueSummary('2026-06-01', '2026-06-30')

      expect(result.totalRevenue).toBe(400)
      expect(result.breakdown[0].percentage).toBe(75)
      expect(result.breakdown[1].percentage).toBe(25)
    })

    it('should use default 30-day range when no dates provided', async () => {
      prisma.transaction.groupBy.mockResolvedValue([])

      const result = await service.getRevenueSummary()

      expect(result.period.start).toBeDefined()
      expect(result.period.end).toBeDefined()
      expect(result.totalRevenue).toBe(0)
    })

    it('should filter out zero-revenue types from breakdown', async () => {
      prisma.transaction.groupBy.mockResolvedValue([
        { type: 'DEPOSIT', _sum: { feeAmount: 100, amount: 10000 }, _count: 2 },
        { type: 'TRANSFER', _sum: { feeAmount: 0, amount: 5000 }, _count: 1 },
      ])

      const result = await service.getRevenueSummary('2026-06-01', '2026-06-30')

      expect(result.breakdown).toHaveLength(1)
      expect(result.breakdown[0].type).toBe('DEPOSIT')
    })
  })

  describe('getRevenueTimeSeries', () => {
    it('should return daily revenue time series', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue([
        { date: new Date('2026-06-20'), value: 100, count: 5 },
        { date: new Date('2026-06-21'), value: 150, count: 8 },
      ])

      const result = await service.getRevenueTimeSeries('day', '2026-06-20', '2026-06-21')

      expect(result.granularity).toBe('day')
      expect(result.data).toHaveLength(2)
      expect(result.data[0].revenue).toBe(100)
      expect(result.data[0].transactionCount).toBe(5)
    })

    it('should roll up to weekly granularity', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue(
        Array.from({ length: 14 }, (_, i) => ({
          date: new Date(2026, 5, i + 1),
          value: 50,
          count: 3,
        })),
      )

      const result = await service.getRevenueTimeSeries('week', '2026-06-01', '2026-06-14')

      expect(result.granularity).toBe('week')
      expect(result.data).toHaveLength(2)
    })

    it('should roll up to monthly granularity', async () => {
      const months = [0, 1, 2, 3, 4, 5]
      const daysInMonth = [31, 28, 31, 30, 31, 30]
      const dailyData = months.flatMap((m, mi) =>
        Array.from({ length: daysInMonth[mi] }, (_, d) => ({
          date: new Date(2026, m, d + 1),
          value: 50,
          count: 3,
        })),
      )

      prisma.dailyMetric.findMany.mockResolvedValue(dailyData)

      const result = await service.getRevenueTimeSeries('month', '2026-01-01', '2026-06-30')

      expect(result.granularity).toBe('month')
      expect(result.data).toHaveLength(6)
    })

    it('should return empty data when no metrics exist', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue([])

      const result = await service.getRevenueTimeSeries('day', '2026-06-01', '2026-06-30')

      expect(result.data).toEqual([])
    })
  })

  describe('getRevenueByType', () => {
    it('should return revenue data for a specific type', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue([
        { date: new Date('2026-06-20'), value: 100 },
        { date: new Date('2026-06-21'), value: 150 },
      ])

      const result = await service.getRevenueByType('DEPOSIT', '2026-06-20', '2026-06-21')

      expect(result.type).toBe('DEPOSIT')
      expect(result.data).toHaveLength(2)
      expect(result.total).toBe(250)
    })
  })

  describe('getDailyRevenueBreakdown', () => {
    it('should return revenue breakdown for a specific date', async () => {
      prisma.transaction.groupBy.mockResolvedValue([
        { type: 'DEPOSIT', _sum: { feeAmount: 50, amount: 5000 }, _count: 3 },
        { type: 'WITHDRAWAL', _sum: { feeAmount: 10, amount: 1000 }, _count: 1 },
      ])

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const result = await service.getDailyRevenueBreakdown()

      expect(result.date).toBe(today.toISOString().slice(0, 10))
      expect(result.totalRevenue).toBe(60)
      expect(result.totalVolume).toBe(6000)
      expect(result.breakdown).toHaveLength(2)
    })

    it('should use today when no date provided', async () => {
      prisma.transaction.groupBy.mockResolvedValue([])

      const result = await service.getDailyRevenueBreakdown()

      expect(result.date).toBeDefined()
      expect(result.totalRevenue).toBe(0)
    })
  })

  describe('getFeeRate', () => {
    it('should calculate effective fee rate', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { feeAmount: 250, amount: 50000 },
        _count: 10,
      })

      const result = await service.getFeeRate('DEPOSIT', '2026-06-01', '2026-06-30')

      expect(result.type).toBe('DEPOSIT')
      expect(result.totalVolume).toBe(50000)
      expect(result.totalFees).toBe(250)
      expect(result.effectiveFeeRate).toBe(0.5)
      expect(result.averageFeePerTransaction).toBe(25)
    })

    it('should return zero rate when no transactions', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { feeAmount: 0, amount: 0 },
        _count: 0,
      })

      const result = await service.getFeeRate('DEPOSIT', '2026-06-01', '2026-06-30')

      expect(result.effectiveFeeRate).toBe(0)
      expect(result.averageFeePerTransaction).toBe(0)
    })

    it('should use default 30-day range when no dates provided', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { feeAmount: 0, amount: 0 },
        _count: 0,
      })

      const result = await service.getFeeRate('DEPOSIT')

      expect(result.period.start).toBeDefined()
      expect(result.period.end).toBeDefined()
    })
  })
})
