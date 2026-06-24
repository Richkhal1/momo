import { Test, TestingModule } from '@nestjs/testing'
import { AdminReportService } from '../services/admin-report.service'
import { MetricAggregationService } from '../services/metric-aggregation.service'
import { RetentionAnalyticsService } from '../services/retention-analytics.service'
import { RevenueAnalyticsService } from '../services/revenue-analytics.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('AdminReportService', () => {
  let service: AdminReportService
  let prisma: any
  let metrics: any
  let retention: any
  let revenue: any

  const mockMetricSummary = (overrides = {}) => ({
    today: 10,
    yesterday: 5,
    totalValue: 100,
    totalCount: 50,
    ...overrides,
  })

  const mockTimeSeriesData = (overrides = {}) => ({
    metric: 'signups',
    dimension: 'total',
    granularity: 'day',
    data: [
      { period: '2026-06-20', value: 10, count: 10 },
      { period: '2026-06-21', value: 15, count: 15 },
    ],
    ...overrides,
  })

  beforeEach(async () => {
    prisma = {
      user: {
        count: jest.fn(),
      },
      virtualCard: {
        count: jest.fn(),
      },
      wallet: {
        aggregate: jest.fn(),
      },
      transaction: {
        count: jest.fn(),
      },
      referralPayout: {
        count: jest.fn(),
      },
      fraudFlag: {
        count: jest.fn(),
      },
      supportTicket: {
        count: jest.fn(),
      },
      userSession: {
        groupBy: jest.fn(),
      },
      dailyMetric: {
        findMany: jest.fn(),
      },
    }

    metrics = {
      getMetricSummary: jest.fn().mockResolvedValue(mockMetricSummary()),
      getMetrics: jest.fn().mockResolvedValue(mockTimeSeriesData()),
    }

    retention = {
      getRetentionData: jest.fn().mockResolvedValue({
        periods: [1, 7, 30, 60, 90],
        cohorts: [],
        summary: {},
      }),
    }

    revenue = {
      getRevenueSummary: jest.fn().mockResolvedValue({
        totalRevenue: 500,
        totalVolume: 50000,
        totalTransactions: 20,
        breakdown: [],
      }),
      getRevenueTimeSeries: jest.fn().mockResolvedValue({
        granularity: 'day',
        data: [],
      }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminReportService,
        { provide: PrismaService, useValue: prisma },
        { provide: MetricAggregationService, useValue: metrics },
        { provide: RetentionAnalyticsService, useValue: retention },
        { provide: RevenueAnalyticsService, useValue: revenue },
      ],
    }).compile()

    service = module.get<AdminReportService>(AdminReportService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('getDashboardOverview', () => {
    it('should return complete dashboard overview', async () => {
      prisma.user.count.mockResolvedValue(500)
      prisma.virtualCard.count.mockResolvedValue(200)
      prisma.wallet.aggregate.mockResolvedValue({
        _sum: { balance: 100000 },
      })

      const result = await service.getDashboardOverview({})

      expect(result.users.total).toBe(500)
      expect(result.cards.total).toBe(200)
      expect(result.walletBalance).toBe(100000)
      expect(result.users.signups.today).toBe(10)
      expect(result.users.activeUsers.today).toBe(10)
      expect(result.transactions.deposits.today).toBe(10)
      expect(result.revenue.today).toBe(10)
      expect(metrics.getMetricSummary).toHaveBeenCalledTimes(7)
    })

    it('should pass date range to metric queries', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)
      prisma.wallet.aggregate.mockResolvedValue({ _sum: { balance: 0 } })

      await service.getDashboardOverview({
        startDate: '2026-06-01',
        endDate: '2026-06-30',
      })

      expect(metrics.getMetricSummary).toHaveBeenCalledWith(
        expect.any(String),
        '2026-06-01',
        '2026-06-30',
      )
    })
  })

  describe('getTimeSeriesReport', () => {
    it('should return time series for all 7 metrics', async () => {
      const result = await service.getTimeSeriesReport({
        granularity: 'day',
      })

      expect(result.signups).toBeDefined()
      expect(result.cards).toBeDefined()
      expect(result.deposits).toBeDefined()
      expect(result.withdrawals).toBeDefined()
      expect(result.topups).toBeDefined()
      expect(result.revenue).toBeDefined()
      expect(result.activeUsers).toBeDefined()
      expect(metrics.getMetrics).toHaveBeenCalledTimes(7)
    })

    it('should pass granularity to metric queries', async () => {
      await service.getTimeSeriesReport({ granularity: 'week' })

      expect(metrics.getMetrics).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ granularity: 'week' }),
      )
    })
  })

  describe('getGrowthReport', () => {
    it('should return daily signups and cumulative users', async () => {
      metrics.getMetrics.mockResolvedValue({
        metric: 'signups',
        data: [
          { period: '2026-06-20', value: 10, count: 10 },
          { period: '2026-06-21', value: 15, count: 15 },
        ],
      })

      prisma.dailyMetric.findMany.mockResolvedValue([
        { date: new Date('2026-06-20'), count: 10, value: 10, metric: 'signups', dimension: 'total' },
        { date: new Date('2026-06-21'), count: 15, value: 15, metric: 'signups', dimension: 'total' },
      ])

      const result = await service.getGrowthReport({})

      expect(result.dailySignups).toHaveLength(2)
      expect(result.cumulativeUsers).toHaveLength(2)
      expect(result.cumulativeUsers[1].count).toBe(25)
      expect(result.totalAtEnd).toBe(25)
    })

    it('should use default 90-day range when no dates provided', async () => {
      metrics.getMetrics.mockResolvedValue({ data: [] })
      prisma.dailyMetric.findMany.mockResolvedValue([])

      const result = await service.getGrowthReport({})

      expect(result.period).toBeDefined()
    })
  })

  describe('getRetentionReport', () => {
    it('should delegate to retention service', async () => {
      retention.getRetentionData.mockResolvedValue({
        periods: [1, 7, 30],
        cohorts: [{ cohortDate: '2026-06-15', totalUsers: 100, d1: { retentionRate: 60 } }],
        summary: {},
      })

      const result = await service.getRetentionReport({
        startDate: '2026-06-01',
        endDate: '2026-06-30',
      })

      expect(result.periods).toEqual([1, 7, 30])
      expect(retention.getRetentionData).toHaveBeenCalledWith({
        startDate: '2026-06-01',
        endDate: '2026-06-30',
      })
    })
  })

  describe('getRevenueReport', () => {
    it('should return summary and time series', async () => {
      const result = await service.getRevenueReport({ granularity: 'month' })

      expect(result.summary).toBeDefined()
      expect(result.timeSeries).toBeDefined()
      expect(revenue.getRevenueSummary).toHaveBeenCalled()
      expect(revenue.getRevenueTimeSeries).toHaveBeenCalledWith('month', undefined, undefined)
    })
  })

  describe('getFullDashboard', () => {
    it('should return overview, timeSeries, retention, and revenue', async () => {
      prisma.user.count.mockResolvedValue(500)
      prisma.virtualCard.count.mockResolvedValue(200)
      prisma.wallet.aggregate.mockResolvedValue({ _sum: { balance: 100000 } })
      metrics.getMetrics.mockResolvedValue({ data: [] })
      prisma.dailyMetric.findMany.mockResolvedValue([])

      const result = await service.getFullDashboard({})

      expect(result.overview).toBeDefined()
      expect(result.timeSeries).toBeDefined()
      expect(result.retention).toBeDefined()
      expect(result.revenue).toBeDefined()
    })
  })

  describe('getAdminAlerts', () => {
    it('should return counts for all alert types', async () => {
      prisma.transaction.count.mockResolvedValue(3)
      prisma.referralPayout.count.mockResolvedValue(2)
      prisma.fraudFlag.count.mockResolvedValue(1)
      prisma.supportTicket.count.mockResolvedValue(5)
      prisma.virtualCard.count.mockResolvedValue(0)

      const result = await service.getAdminAlerts()

      expect(result.failedTransactions).toBe(3)
      expect(result.pendingPayouts).toBe(2)
      expect(result.flaggedFraud).toBe(1)
      expect(result.openTickets).toBe(5)
      expect(result.expiredCards).toBe(0)
      expect(result.totalAlerts).toBe(11)
    })

    it('should query today for failed transactions', async () => {
      prisma.transaction.count.mockResolvedValue(0)
      prisma.referralPayout.count.mockResolvedValue(0)
      prisma.fraudFlag.count.mockResolvedValue(0)
      prisma.supportTicket.count.mockResolvedValue(0)
      prisma.virtualCard.count.mockResolvedValue(0)

      await service.getAdminAlerts()

      expect(prisma.transaction.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'FAILED',
            createdAt: expect.any(Object),
          }),
        }),
      )
    })
  })

  describe('getSystemHealth', () => {
    it('should return healthy status when error rate is low', async () => {
      prisma.transaction.count.mockResolvedValueOnce(100).mockResolvedValueOnce(2)
      prisma.userSession.groupBy.mockResolvedValue(
        Array.from({ length: 25 }, (_, i) => ({ userId: `u${i}`, _count: { sessionId: 1 } })),
      )
      prisma.user.count.mockResolvedValue(500)

      const result = await service.getSystemHealth()

      expect(result.status).toBe('healthy')
      expect(result.lastHour.transactions).toBe(100)
      expect(result.lastHour.errors).toBe(2)
      expect(result.lastHour.errorRate).toBe(2)
      expect(result.users.active).toBe(25)
      expect(result.users.total).toBe(500)
    })

    it('should return degraded status when error rate is high', async () => {
      prisma.transaction.count.mockResolvedValueOnce(50).mockResolvedValueOnce(15)
      prisma.userSession.groupBy.mockResolvedValue([])
      prisma.user.count.mockResolvedValue(500)

      const result = await service.getSystemHealth()

      expect(result.status).toBe('degraded')
      expect(result.lastHour.errorRate).toBe(30)
    })
  })

  describe('exportCsv', () => {
    it('should generate CSV string from metric data', async () => {
      const csv = await service.exportCsv('signups', '2026-06-20', '2026-06-21')

      expect(csv).toContain('period,metric,dimension,value,count')
      expect(csv).toContain('2026-06-20,signups,total,10,10')
      expect(csv).toContain('2026-06-21,signups,total,15,15')
    })

    it('should pass parameters to getMetrics', async () => {
      await service.exportCsv('deposits', '2026-06-01', '2026-06-30')

      expect(metrics.getMetrics).toHaveBeenCalledWith('deposits', {
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        granularity: 'day',
      })
    })
  })
})
