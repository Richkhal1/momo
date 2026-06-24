import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { MetricAggregationService } from './metric-aggregation.service'
import { RetentionAnalyticsService } from './retention-analytics.service'
import { RevenueAnalyticsService } from './revenue-analytics.service'
import { ReportQueryDto } from '../dto'

@Injectable()
export class AdminReportService {
  private readonly logger = new Logger(AdminReportService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricAggregationService,
    private readonly retention: RetentionAnalyticsService,
    private readonly revenue: RevenueAnalyticsService,
  ) {}

  async getDashboardOverview(query: ReportQueryDto) {
    const startDate = query.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const endDate = query.endDate || new Date().toISOString()

    const [signups, cardsCreated, deposits, withdrawals, topups, revenue, activeUsers, totalUsers, totalCards] = await Promise.all([
      this.metrics.getMetricSummary('signups', startDate, endDate),
      this.metrics.getMetricSummary('cards_created', startDate, endDate),
      this.metrics.getMetricSummary('deposits', startDate, endDate),
      this.metrics.getMetricSummary('withdrawals', startDate, endDate),
      this.metrics.getMetricSummary('topups', startDate, endDate),
      this.metrics.getMetricSummary('revenue', startDate, endDate),
      this.metrics.getMetricSummary('active_users', startDate, endDate),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.virtualCard.count({ where: { deletedAt: null } }),
    ])

    const totalWalletBalance = await this.prisma.wallet.aggregate({
      _sum: { balance: true },
    })

    return {
      period: { start: startDate, end: endDate },
      users: {
        total: totalUsers,
        signups,
        activeUsers,
      },
      cards: {
        total: totalCards,
        created: cardsCreated,
      },
      transactions: {
        deposits,
        withdrawals,
        topups,
      },
      revenue,
      walletBalance: Number(totalWalletBalance._sum.balance || 0),
    }
  }

  async getTimeSeriesReport(query: ReportQueryDto) {
    const startDate = query.startDate
    const endDate = query.endDate
    const granularity = query.granularity || 'day'

    const [signups, cards, deposits, withdrawals, topups, revenue, activeUsers] = await Promise.all([
      this.metrics.getMetrics('signups', { startDate, endDate, granularity }),
      this.metrics.getMetrics('cards_created', { startDate, endDate, granularity }),
      this.metrics.getMetrics('deposits', { startDate, endDate, granularity }),
      this.metrics.getMetrics('withdrawals', { startDate, endDate, granularity }),
      this.metrics.getMetrics('topups', { startDate, endDate, granularity }),
      this.metrics.getMetrics('revenue', { startDate, endDate, granularity }),
      this.metrics.getMetrics('active_users', { startDate, endDate, granularity }),
    ])

    return { signups, cards, deposits, withdrawals, topups, revenue, activeUsers }
  }

  async getGrowthReport(query: ReportQueryDto) {
    const startDate = query.startDate || new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()
    const endDate = query.endDate || new Date().toISOString()

    const [signupsSeries, userTotal] = await Promise.all([
      this.metrics.getMetrics('signups', { startDate, endDate, granularity: 'day' }),
      this.getCumulativeUserCounts(startDate, endDate),
    ])

    return {
      period: { start: startDate, end: endDate },
      dailySignups: signupsSeries.data,
      cumulativeUsers: userTotal,
      totalAtEnd: userTotal.length > 0 ? userTotal[userTotal.length - 1].count : 0,
    }
  }

  private async getCumulativeUserCounts(startDate: string, endDate: string) {
    const signups = await this.prisma.dailyMetric.findMany({
      where: {
        metric: 'signups',
        dimension: 'total',
        date: { gte: new Date(startDate), lte: new Date(endDate) },
      },
      orderBy: { date: 'asc' },
    })

    let cumulative = 0
    return signups.map((s) => {
      cumulative += s.count
      return { period: s.date.toISOString().slice(0, 10), count: cumulative }
    })
  }

  async getRetentionReport(query: ReportQueryDto) {
    const result = await this.retention.getRetentionData({
      startDate: query.startDate,
      endDate: query.endDate,
    })
    return result
  }

  async getRevenueReport(query: ReportQueryDto) {
    const startDate = query.startDate
    const endDate = query.endDate
    const granularity = query.granularity || 'day'

    const [summary, timeSeries] = await Promise.all([
      this.revenue.getRevenueSummary(startDate, endDate),
      this.revenue.getRevenueTimeSeries(granularity, startDate, endDate),
    ])

    return { summary, timeSeries }
  }

  async getFullDashboard(query: ReportQueryDto) {
    const [overview, timeSeries, retention, revenue] = await Promise.all([
      this.getDashboardOverview(query),
      this.getTimeSeriesReport(query),
      this.getRetentionReport(query),
      this.getRevenueReport(query),
    ])

    return { overview, timeSeries, retention, revenue }
  }

  async getAdminAlerts() {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [failedTransactions, pendingPayouts, flaggedFraud, openTickets, expiredCards] = await Promise.all([
      this.prisma.transaction.count({ where: { status: 'FAILED', createdAt: { gte: today } } }),
      this.prisma.referralPayout.count({ where: { status: 'PENDING' } }),
      this.prisma.fraudFlag.count({ where: { resolvedAt: null } }),
      this.prisma.supportTicket.count({ where: { status: { not: 'CLOSED' } } }),
      this.prisma.virtualCard.count({ where: { status: 'EXPIRED', closedAt: null } }),
    ])

    return {
      failedTransactions,
      pendingPayouts,
      flaggedFraud,
      openTickets,
      expiredCards,
      totalAlerts: failedTransactions + pendingPayouts + flaggedFraud + openTickets + expiredCards,
    }
  }

  async getSystemHealth() {
    const now = new Date()
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000)

    const [recentTransactions, recentErrors, activeUsers, totalUsers] = await Promise.all([
      this.prisma.transaction.count({ where: { createdAt: { gte: hourAgo } } }),
      this.prisma.transaction.count({ where: { status: 'FAILED', createdAt: { gte: hourAgo } } }),
      this.prisma.userSession.groupBy({
        by: ['userId'],
        where: { startedAt: { gte: hourAgo } },
        _count: true,
      }),
      this.prisma.user.count({ where: { isActive: true, deletedAt: null } }),
    ])

    return {
      status: recentErrors > 10 ? 'degraded' : 'healthy',
      uptime: process.uptime(),
      lastHour: {
        transactions: recentTransactions,
        errors: recentErrors,
        errorRate: recentTransactions > 0 ? Math.round((recentErrors / recentTransactions) * 10000) / 100 : 0,
      },
      users: {
        active: activeUsers.length,
        total: totalUsers,
      },
      timestamp: now.toISOString(),
    }
  }

  async exportCsv(metric: string, startDate?: string, endDate?: string) {
    const data = await this.metrics.getMetrics(metric, {
      startDate,
      endDate,
      granularity: 'day',
    })

    const header = 'period,metric,dimension,value,count\n'
    const rows = (data as any).data.map((d: any) =>
      `${d.period},${metric},total,${d.value},${d.count}`
    ).join('\n')

    return header + rows
  }
}
