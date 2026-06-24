import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class MetricAggregationService implements OnModuleInit {
  private readonly logger = new Logger(MetricAggregationService.name)
  private hourlyTimer: ReturnType<typeof setInterval> | null = null
  private dailyTimer: ReturnType<typeof setInterval> | null = null

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.scheduleCrons()
  }

  private scheduleCrons() {
    const now = new Date()
    const msUntilNextHour = (60 - now.getMinutes()) * 60 * 1000 - now.getSeconds() * 1000 - now.getMilliseconds()
    setTimeout(() => {
      this.aggregateHourly()
      this.hourlyTimer = setInterval(() => this.aggregateHourly(), 60 * 60 * 1000)
    }, msUntilNextHour)

    const midnight = new Date(now)
    midnight.setDate(midnight.getDate() + 1)
    midnight.setHours(0, 0, 0, 0)
    const msUntilMidnight = midnight.getTime() - now.getTime()
    setTimeout(() => {
      this.aggregateDaily()
      this.dailyTimer = setInterval(() => this.aggregateDaily(), 24 * 60 * 60 * 1000)
    }, msUntilMidnight)

    this.logger.log('Metric aggregation cron jobs scheduled')
  }

  async aggregateHourly() {
    const hour = new Date()
    hour.setMinutes(0, 0, 0)
    hour.setHours(hour.getHours() - 1)

    await Promise.all([
      this.aggregateSignups(hour, 'hour'),
      this.aggregateCardsCreated(hour, 'hour'),
      this.aggregateDeposits(hour, 'hour'),
      this.aggregateWithdrawals(hour, 'hour'),
      this.aggregateTopups(hour, 'hour'),
      this.aggregateRevenue(hour, 'hour'),
      this.aggregateActiveUsers(hour, 'hour'),
    ])

    this.logger.log(`Hourly metrics aggregated for ${hour.toISOString()}`)
  }

  async aggregateDaily() {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    yesterday.setHours(0, 0, 0, 0)

    await Promise.all([
      this.aggregateSignups(yesterday, 'day'),
      this.aggregateCardsCreated(yesterday, 'day'),
      this.aggregateDeposits(yesterday, 'day'),
      this.aggregateWithdrawals(yesterday, 'day'),
      this.aggregateTopups(yesterday, 'day'),
      this.aggregateRevenue(yesterday, 'day'),
      this.aggregateActiveUsers(yesterday, 'day'),
    ])

    this.logger.log(`Daily metrics aggregated for ${yesterday.toISOString().slice(0, 10)}`)
  }

  private async upsertMetric(
    granularity: 'hour' | 'day',
    date: Date,
    metric: string,
    dimension: string,
    value: number,
    count: number,
  ) {
    if (granularity === 'hour') {
      await this.prisma.hourlyMetric.upsert({
        where: { hour_metric_dimension: { hour: date, metric, dimension } },
        create: { hour: date, metric, dimension, value, count },
        update: { value, count },
      })
    } else {
      await this.prisma.dailyMetric.upsert({
        where: { date_metric_dimension: { date, metric, dimension } },
        create: { date, metric, dimension, value, count },
        update: { value, count },
      })
    }
  }

  private async aggregateSignups(date: Date, granularity: 'hour' | 'day') {
    const endDate = granularity === 'hour'
      ? new Date(date.getTime() + 60 * 60 * 1000)
      : new Date(date.getTime() + 24 * 60 * 60 * 1000)

    const count = await this.prisma.user.count({
      where: { createdAt: { gte: date, lt: endDate } },
    })

    if (count === 0) return

    await this.upsertMetric(granularity, date, 'signups', 'total', count, count)

    await this.aggregateByKycTier(date, granularity, endDate)
  }

  private async aggregateByKycTier(date: Date, granularity: 'hour' | 'day', endDate: Date) {
    const byTier = await this.prisma.user.groupBy({
      by: ['kycTier'],
      where: { createdAt: { gte: date, lt: endDate } },
      _count: { id: true },
    })

    for (const tier of byTier) {
      const dimension = `kyc_${tier.kycTier.toLowerCase()}`
      try {
        await this.upsertMetric(granularity, date, 'signups', dimension, tier._count.id, tier._count.id)
      } catch (e) {
        // Unique constraint may race
      }
    }
  }

  private async aggregateCardsCreated(date: Date, granularity: 'hour' | 'day') {
    const endDate = granularity === 'hour'
      ? new Date(date.getTime() + 60 * 60 * 1000)
      : new Date(date.getTime() + 24 * 60 * 60 * 1000)

    const [total, byType, byBrand] = await Promise.all([
      this.prisma.virtualCard.count({ where: { createdAt: { gte: date, lt: endDate } } }),
      this.prisma.virtualCard.groupBy({
        by: ['cardType'],
        where: { createdAt: { gte: date, lt: endDate } },
        _count: { id: true },
      }),
      this.prisma.virtualCard.groupBy({
        by: ['brand'],
        where: { createdAt: { gte: date, lt: endDate } },
        _count: { id: true },
      }),
    ])

    if (total === 0) return

    await this.upsertMetric(granularity, date, 'cards_created', 'total', total, total)

    for (const ct of byType) {
      const dim = `type_${ct.cardType.toLowerCase()}`
      try {
        await this.upsertMetric(granularity, date, 'cards_created', dim, ct._count.id, ct._count.id)
      } catch (e) { /* skip race */ }
    }

    for (const b of byBrand) {
      const dim = `brand_${b.brand.toLowerCase()}`
      try {
        await this.upsertMetric(granularity, date, 'cards_created', dim, b._count.id, b._count.id)
      } catch (e) { /* skip race */ }
    }
  }

  private async aggregateDeposits(date: Date, granularity: 'hour' | 'day') {
    await this.aggregateTransactions(date, granularity, 'DEPOSIT', 'deposits')
  }

  private async aggregateWithdrawals(date: Date, granularity: 'hour' | 'day') {
    await this.aggregateTransactions(date, granularity, 'WITHDRAWAL', 'withdrawals')
  }

  private async aggregateTopups(date: Date, granularity: 'hour' | 'day') {
    await this.aggregateTransactions(date, granularity, 'CARD_TOPUP', 'topups')
  }

  private async aggregateTransactions(date: Date, granularity: 'hour' | 'day', type: string, metric: string) {
    const endDate = granularity === 'hour'
      ? new Date(date.getTime() + 60 * 60 * 1000)
      : new Date(date.getTime() + 24 * 60 * 60 * 1000)

    const agg = await this.prisma.transaction.aggregate({
      where: {
        type: type as any,
        status: 'SUCCESS',
        createdAt: { gte: date, lt: endDate },
      },
      _sum: { amount: true, feeAmount: true },
      _count: true,
    })

    if (agg._count === 0) return

    const value = Number(agg._sum.amount || 0)
    const fees = Number(agg._sum.feeAmount || 0)
    const count = agg._count

    await this.upsertMetric(granularity, date, metric, 'total', value, count)

    const feeMetric = `${metric}_fees`
    try {
      await this.upsertMetric(granularity, date, feeMetric, 'total', fees, count)
    } catch (e) { /* skip race */ }
  }

  private async aggregateRevenue(date: Date, granularity: 'hour' | 'day') {
    const endDate = granularity === 'hour'
      ? new Date(date.getTime() + 60 * 60 * 1000)
      : new Date(date.getTime() + 24 * 60 * 60 * 1000)

    const byType = await this.prisma.transaction.groupBy({
      by: ['type'],
      where: {
        status: 'SUCCESS',
        createdAt: { gte: date, lt: endDate },
      },
      _sum: { feeAmount: true },
    })

    if (byType.length === 0) return

    const totalRevenue = byType.reduce((s, r) => s + Number(r._sum.feeAmount || 0), 0)
    const metric = 'revenue'

    await this.upsertMetric(granularity, date, metric, 'total', totalRevenue, byType.length)

    for (const t of byType) {
      const dim = `type_${t.type.toLowerCase()}`
      const rev = Number(t._sum.feeAmount || 0)
      if (rev <= 0) continue
      try {
        await this.upsertMetric(granularity, date, metric, dim, rev, 1)
      } catch (e) { /* skip race */ }
    }
  }

  private async aggregateActiveUsers(date: Date, granularity: 'hour' | 'day') {
    const endDate = granularity === 'hour'
      ? new Date(date.getTime() + 60 * 60 * 1000)
      : new Date(date.getTime() + 24 * 60 * 60 * 1000)

    const activeUsers = await this.prisma.userSession.groupBy({
      by: ['userId'],
      where: {
        startedAt: { gte: date, lt: endDate },
      },
      _count: { sessionId: true },
    })

    if (activeUsers.length === 0) return

    await this.upsertMetric(granularity, date, 'active_users', 'total', activeUsers.length, activeUsers.length)
  }

  async runBackfill(startDate: string, endDate?: string) {
    const start = new Date(startDate)
    const end = endDate ? new Date(endDate) : new Date()
    const days: Date[] = []

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d))
    }

    this.logger.log(`Backfilling ${days.length} days of metrics...`)
    for (const day of days) {
      day.setHours(0, 0, 0, 0)
      await Promise.all([
        this.aggregateSignups(day, 'day'),
        this.aggregateCardsCreated(day, 'day'),
        this.aggregateDeposits(day, 'day'),
        this.aggregateWithdrawals(day, 'day'),
        this.aggregateTopups(day, 'day'),
        this.aggregateRevenue(day, 'day'),
        this.aggregateActiveUsers(day, 'day'),
      ])
    }
    this.logger.log(`Backfill complete for ${days.length} days`)
    return { backfilledDays: days.length }
  }

  async getMetrics(metric: string, query: {
    startDate?: string
    endDate?: string
    granularity?: string
    dimension?: string
  }) {
    const dimension = query.dimension || 'total'
    const granularity = query.granularity || 'day'

    if (granularity === 'hour') {
      return this.queryHourlyMetrics(metric, dimension, query.startDate, query.endDate)
    }
    return this.queryDailyMetrics(metric, dimension, query.startDate, query.endDate, granularity)
  }

  private async queryDailyMetrics(metric: string, dimension: string, startDate?: string, endDate?: string, granularity?: string) {
    const where: any = { metric, dimension }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }

    const metrics = await this.prisma.dailyMetric.findMany({
      where,
      orderBy: { date: 'asc' },
    })

    let result = metrics.map((m) => ({
      period: m.date.toISOString().slice(0, 10),
      value: m.value,
      count: m.count,
    }))

    if (granularity === 'week') {
      result = this.rollUpToWeeks(result)
    } else if (granularity === 'month') {
      result = this.rollUpToMonths(result)
    }

    return { metric, dimension, granularity: granularity || 'day', data: result }
  }

  private async queryHourlyMetrics(metric: string, dimension: string, startDate?: string, endDate?: string) {
    const where: any = { metric, dimension }
    if (startDate || endDate) {
      where.hour = {}
      if (startDate) where.hour.gte = new Date(startDate)
      if (endDate) where.hour.lte = new Date(endDate)
    }

    const metrics = await this.prisma.hourlyMetric.findMany({
      where,
      orderBy: { hour: 'asc' },
    })

    return {
      metric,
      dimension,
      granularity: 'hour',
      data: metrics.map((m) => ({
        period: m.hour.toISOString(),
        value: m.value,
        count: m.count,
      })),
    }
  }

  private rollUpToWeeks(daily: { period: string; value: number; count: number }[]) {
    const weeks: Record<string, { value: number; count: number }> = {}
    for (const d of daily) {
      const date = new Date(d.period)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      const key = weekStart.toISOString().slice(0, 10)
      weeks[key] = weeks[key] || { value: 0, count: 0 }
      weeks[key].value += d.value
      weeks[key].count += d.count
    }
    return Object.entries(weeks).map(([period, v]) => ({ period, ...v }))
  }

  private rollUpToMonths(daily: { period: string; value: number; count: number }[]) {
    const months: Record<string, { value: number; count: number }> = {}
    for (const d of daily) {
      const key = d.period.slice(0, 7)
      months[key] = months[key] || { value: 0, count: 0 }
      months[key].value += d.value
      months[key].count += d.count
    }
    return Object.entries(months).map(([period, v]) => ({ period, ...v }))
  }

  async getMetricSummary(metric: string, startDate?: string, endDate?: string) {
    const where: any = { metric, dimension: 'total' }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }

    const [today, yesterday, total] = await Promise.all([
      this.prisma.dailyMetric.findUnique({
        where: { date_metric_dimension: { date: new Date(new Date().toISOString().slice(0, 10)), metric, dimension: 'total' } },
      }),
      this.prisma.dailyMetric.findUnique({
        where: { date_metric_dimension: { date: new Date(new Date(Date.now() - 86400000).toISOString().slice(0, 10)), metric, dimension: 'total' } },
      }),
      this.prisma.dailyMetric.aggregate({
        where,
        _sum: { value: true, count: true },
      }),
    ])

    return {
      metric,
      today: today?.value || 0,
      yesterday: yesterday?.value || 0,
      totalValue: Number(total._sum.value || 0),
      totalCount: Number(total._sum.count || 0),
    }
  }

  async getMetricNames(): Promise<string[]> {
    const results = await this.prisma.dailyMetric.groupBy({
      by: ['metric'],
      orderBy: { _count: { metric: 'desc' } },
    })
    return results.map((r) => r.metric)
  }

  async getDimensions(metric: string): Promise<string[]> {
    const results = await this.prisma.dailyMetric.groupBy({
      by: ['dimension'],
      where: { metric },
    })
    return results.map((r) => r.dimension)
  }
}
