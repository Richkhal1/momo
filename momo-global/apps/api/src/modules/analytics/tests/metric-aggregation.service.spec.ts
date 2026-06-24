import { Test, TestingModule } from '@nestjs/testing'
import { MetricAggregationService } from '../services/metric-aggregation.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('MetricAggregationService', () => {
  let service: MetricAggregationService
  let prisma: any

  const mockDate = new Date('2026-06-21T10:00:00Z')

  beforeEach(async () => {
    prisma = {
      user: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      virtualCard: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      transaction: {
        aggregate: jest.fn(),
        groupBy: jest.fn(),
      },
      userSession: {
        groupBy: jest.fn(),
      },
      hourlyMetric: {
        findMany: jest.fn(),
        upsert: jest.fn(),
      },
      dailyMetric: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
        aggregate: jest.fn(),
        groupBy: jest.fn(),
      },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricAggregationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = module.get<MetricAggregationService>(MetricAggregationService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('aggregateSignups', () => {
    it('should aggregate total signups', async () => {
      prisma.user.count.mockResolvedValue(10)
      prisma.user.groupBy.mockResolvedValue([])
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateSignups(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'signups', dimension: 'total' } },
          create: expect.objectContaining({ value: 10, count: 10 }),
        }),
      )
    })

    it('should skip when no signups', async () => {
      prisma.user.count.mockResolvedValue(0)

      await (service as any).aggregateSignups(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).not.toHaveBeenCalled()
    })

    it('should aggregate by KYC tier', async () => {
      prisma.user.count.mockResolvedValue(10)
      prisma.user.groupBy.mockResolvedValue([
        { kycTier: 'UNVERIFIED', _count: { id: 5 } },
        { kycTier: 'BASIC', _count: { id: 3 } },
        { kycTier: 'VERIFIED', _count: { id: 2 } },
      ])
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateSignups(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledTimes(4)
      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'signups', dimension: 'kyc_unverified' } },
          create: expect.objectContaining({ value: 5, count: 5 }),
        }),
      )
    })
  })

  describe('aggregateCardsCreated', () => {
    it('should aggregate total cards by type and brand', async () => {
      prisma.virtualCard.count.mockResolvedValue(10)
      prisma.virtualCard.groupBy
        .mockResolvedValueOnce([
          { cardType: 'SINGLE_USE', _count: { id: 6 } },
          { cardType: 'REUSABLE', _count: { id: 4 } },
        ])
        .mockResolvedValueOnce([
          { brand: 'VISA', _count: { id: 7 } },
          { brand: 'MASTERCARD', _count: { id: 3 } },
        ])
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateCardsCreated(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'cards_created', dimension: 'total' } },
          create: expect.objectContaining({ value: 10, count: 10 }),
        }),
      )
      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'cards_created', dimension: 'type_single_use' } },
        }),
      )
      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'cards_created', dimension: 'brand_visa' } },
        }),
      )
    })

    it('should skip when no cards created', async () => {
      prisma.virtualCard.count.mockResolvedValue(0)

      await (service as any).aggregateCardsCreated(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).not.toHaveBeenCalled()
    })
  })

  describe('aggregateDeposits', () => {
    it('should aggregate deposit volume and fees', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { amount: 5000, feeAmount: 25 },
        _count: 15,
      })
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateDeposits(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'deposits', dimension: 'total' } },
          create: expect.objectContaining({ value: 5000, count: 15 }),
        }),
      )
      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'deposits_fees', dimension: 'total' } },
          create: expect.objectContaining({ value: 25, count: 15 }),
        }),
      )
    })

    it('should skip when no deposits', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { amount: 0, feeAmount: 0 },
        _count: 0,
      })

      await (service as any).aggregateDeposits(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).not.toHaveBeenCalled()
    })
  })

  describe('aggregateWithdrawals', () => {
    it('should aggregate withdrawal volume and fees', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { amount: 2000, feeAmount: 10 },
        _count: 5,
      })
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateWithdrawals(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'withdrawals', dimension: 'total' } },
          create: expect.objectContaining({ value: 2000, count: 5 }),
        }),
      )
    })
  })

  describe('aggregateTopups', () => {
    it('should aggregate card topup volume', async () => {
      prisma.transaction.aggregate.mockResolvedValue({
        _sum: { amount: 1000, feeAmount: 5 },
        _count: 8,
      })
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateTopups(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'topups', dimension: 'total' } },
          create: expect.objectContaining({ value: 1000, count: 8 }),
        }),
      )
    })
  })

  describe('aggregateRevenue', () => {
    it('should aggregate revenue by transaction type', async () => {
      prisma.transaction.groupBy.mockResolvedValue([
        { type: 'DEPOSIT', _sum: { feeAmount: 25 } },
        { type: 'WITHDRAWAL', _sum: { feeAmount: 10 } },
      ])
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateRevenue(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'revenue', dimension: 'total' } },
          create: expect.objectContaining({ value: 35 }),
        }),
      )
      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'revenue', dimension: 'type_deposit' } },
          create: expect.objectContaining({ value: 25 }),
        }),
      )
    })

    it('should skip when no revenue', async () => {
      prisma.transaction.groupBy.mockResolvedValue([])

      await (service as any).aggregateRevenue(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).not.toHaveBeenCalled()
    })
  })

  describe('aggregateActiveUsers', () => {
    it('should aggregate active user count', async () => {
      prisma.userSession.groupBy.mockResolvedValue([
        { userId: 'u1', _count: { sessionId: 5 } },
        { userId: 'u2', _count: { sessionId: 3 } },
        { userId: 'u3', _count: { sessionId: 1 } },
      ])
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).aggregateActiveUsers(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { date_metric_dimension: { date: mockDate, metric: 'active_users', dimension: 'total' } },
          create: expect.objectContaining({ value: 3, count: 3 }),
        }),
      )
    })

    it('should skip when no active users', async () => {
      prisma.userSession.groupBy.mockResolvedValue([])

      await (service as any).aggregateActiveUsers(mockDate, 'day')

      expect(prisma.dailyMetric.upsert).not.toHaveBeenCalled()
    })
  })

  describe('aggregateHourly', () => {
    it('should aggregate all metrics for the past hour', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)
      prisma.transaction.aggregate.mockResolvedValue({ _sum: { amount: 0, feeAmount: 0 }, _count: 0 })
      prisma.transaction.groupBy.mockResolvedValue([])
      prisma.userSession.groupBy.mockResolvedValue([])

      await service.aggregateHourly()

      expect(prisma.user.count).toHaveBeenCalled()
      expect(prisma.virtualCard.count).toHaveBeenCalled()
      expect(prisma.transaction.aggregate).toHaveBeenCalledTimes(3)
      expect(prisma.transaction.groupBy).toHaveBeenCalled()
      expect(prisma.userSession.groupBy).toHaveBeenCalled()
    })
  })

  describe('aggregateDaily', () => {
    it('should aggregate all metrics for yesterday', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)
      prisma.transaction.aggregate.mockResolvedValue({ _sum: { amount: 0, feeAmount: 0 }, _count: 0 })
      prisma.transaction.groupBy.mockResolvedValue([])
      prisma.userSession.groupBy.mockResolvedValue([])

      await service.aggregateDaily()

      expect(prisma.user.count).toHaveBeenCalled()
      expect(prisma.virtualCard.count).toHaveBeenCalled()
    })
  })

  describe('upsertMetric', () => {
    it('should upsert hourly metric', async () => {
      prisma.hourlyMetric.upsert.mockResolvedValue({})

      await (service as any).upsertMetric('hour', mockDate, 'signups', 'total', 10, 10)

      expect(prisma.hourlyMetric.upsert).toHaveBeenCalledWith({
        where: { hour_metric_dimension: { hour: mockDate, metric: 'signups', dimension: 'total' } },
        create: { hour: mockDate, metric: 'signups', dimension: 'total', value: 10, count: 10 },
        update: { value: 10, count: 10 },
      })
    })

    it('should upsert daily metric', async () => {
      prisma.dailyMetric.upsert.mockResolvedValue({})

      await (service as any).upsertMetric('day', mockDate, 'signups', 'total', 10, 10)

      expect(prisma.dailyMetric.upsert).toHaveBeenCalledWith({
        where: { date_metric_dimension: { date: mockDate, metric: 'signups', dimension: 'total' } },
        create: { date: mockDate, metric: 'signups', dimension: 'total', value: 10, count: 10 },
        update: { value: 10, count: 10 },
      })
    })
  })

  describe('getMetrics', () => {
    it('should return daily metrics with default granularity', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue([
        { date: new Date('2026-06-20'), value: 10, count: 10 },
        { date: new Date('2026-06-21'), value: 15, count: 15 },
      ])

      const result = await service.getMetrics('signups', {})

      expect(result.granularity).toBe('day')
      expect(result.data).toHaveLength(2)
      expect(result.data[0].period).toBe('2026-06-20')
    })

    it('should return hourly metrics', async () => {
      prisma.hourlyMetric.findMany.mockResolvedValue([
        { hour: new Date('2026-06-21T09:00:00Z'), value: 5, count: 5 },
      ])

      const result = await service.getMetrics('signups', { granularity: 'hour' })

      expect(result.granularity).toBe('hour')
      expect(result.data).toHaveLength(1)
    })

    it('should filter by dimension', async () => {
      prisma.dailyMetric.findMany.mockResolvedValue([])

      await service.getMetrics('signups', { dimension: 'kyc_verified' })

      expect(prisma.dailyMetric.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ metric: 'signups', dimension: 'kyc_verified' }),
        }),
      )
    })

    it('should roll up to weekly granularity', async () => {
      const dailyData = [
        { date: new Date('2026-06-15'), value: 10, count: 10 },
        { date: new Date('2026-06-16'), value: 20, count: 20 },
      ]
      prisma.dailyMetric.findMany.mockResolvedValue(dailyData)

      const result = await service.getMetrics('signups', { granularity: 'week' })

      expect(result.granularity).toBe('week')
      expect(result.data).toHaveLength(1)
    })

    it('should roll up to monthly granularity', async () => {
      const dailyData = Array.from({ length: 30 }, (_, i) => ({
        date: new Date(2026, 5, i + 1),
        value: 10,
        count: 10,
      }))
      prisma.dailyMetric.findMany.mockResolvedValue(dailyData)

      const result = await service.getMetrics('signups', { granularity: 'month' })

      expect(result.granularity).toBe('month')
      expect(result.data).toHaveLength(1)
    })
  })

  describe('getMetricSummary', () => {
    it('should return today, yesterday, and total', async () => {
      const today = new Date(new Date().toISOString().slice(0, 10))
      const yesterday = new Date(new Date(Date.now() - 86400000).toISOString().slice(0, 10))

      prisma.dailyMetric.findUnique
        .mockResolvedValueOnce({ value: 15, count: 15 })
        .mockResolvedValueOnce({ value: 10, count: 10 })
      prisma.dailyMetric.aggregate.mockResolvedValue({
        _sum: { value: 100, count: 100 },
      })

      const result = await service.getMetricSummary('signups')

      expect(result.metric).toBe('signups')
      expect(result.today).toBe(15)
      expect(result.yesterday).toBe(10)
      expect(result.totalValue).toBe(100)
      expect(result.totalCount).toBe(100)
    })

    it('should return zeroes when no data', async () => {
      prisma.dailyMetric.findUnique.mockResolvedValue(null)
      prisma.dailyMetric.aggregate.mockResolvedValue({
        _sum: { value: null, count: null },
      })

      const result = await service.getMetricSummary('signups')

      expect(result.today).toBe(0)
      expect(result.yesterday).toBe(0)
      expect(result.totalValue).toBe(0)
      expect(result.totalCount).toBe(0)
    })
  })

  describe('getMetricNames', () => {
    it('should return distinct metric names', async () => {
      prisma.dailyMetric.groupBy.mockResolvedValue([
        { metric: 'signups' },
        { metric: 'deposits' },
        { metric: 'withdrawals' },
      ])

      const result = await service.getMetricNames()

      expect(result).toEqual(['signups', 'deposits', 'withdrawals'])
    })

    it('should return empty array when no metrics exist', async () => {
      prisma.dailyMetric.groupBy.mockResolvedValue([])

      const result = await service.getMetricNames()

      expect(result).toEqual([])
    })
  })

  describe('getDimensions', () => {
    it('should return distinct dimensions for a metric', async () => {
      prisma.dailyMetric.groupBy.mockResolvedValue([
        { dimension: 'total' },
        { dimension: 'kyc_verified' },
      ])

      const result = await service.getDimensions('signups')

      expect(result).toEqual(['total', 'kyc_verified'])
    })
  })

  describe('runBackfill', () => {
    it('should backfill from start date to end date', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)
      prisma.transaction.aggregate.mockResolvedValue({ _sum: { amount: 0, feeAmount: 0 }, _count: 0 })
      prisma.transaction.groupBy.mockResolvedValue([])
      prisma.userSession.groupBy.mockResolvedValue([])

      const result = await service.runBackfill('2026-06-20', '2026-06-21')

      expect(result.backfilledDays).toBe(2)
    })

    it('should backfill from start date to today when no end date', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)
      prisma.transaction.aggregate.mockResolvedValue({ _sum: { amount: 0, feeAmount: 0 }, _count: 0 })
      prisma.transaction.groupBy.mockResolvedValue([])
      prisma.userSession.groupBy.mockResolvedValue([])

      const result = await service.runBackfill('2026-06-21')

      expect(result.backfilledDays).toBeGreaterThanOrEqual(1)
    })
  })

  describe('rollUpToWeeks', () => {
    it('should roll up daily data into weekly buckets', () => {
      const daily = [
        { period: '2026-06-15', value: 10, count: 10 },
        { period: '2026-06-16', value: 20, count: 20 },
      ]
      const result = (service as any).rollUpToWeeks(daily)

      expect(result).toHaveLength(1)
      expect(result[0].value).toBe(30)
      expect(result[0].count).toBe(30)
    })
  })

  describe('rollUpToMonths', () => {
    it('should roll up daily data into monthly buckets', () => {
      const daily = [
        { period: '2026-06-01', value: 10, count: 10 },
        { period: '2026-06-15', value: 20, count: 20 },
        { period: '2026-07-01', value: 15, count: 15 },
      ]
      const result = (service as any).rollUpToMonths(daily)

      expect(result).toHaveLength(2)
      expect(result.find((r: any) => r.period === '2026-06')!.value).toBe(30)
      expect(result.find((r: any) => r.period === '2026-07')!.value).toBe(15)
    })
  })
})
