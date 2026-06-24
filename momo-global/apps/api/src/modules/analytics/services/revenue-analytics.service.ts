import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class RevenueAnalyticsService {
  private readonly logger = new Logger(RevenueAnalyticsService.name)

  constructor(private readonly prisma: PrismaService) {}

  async getRevenueSummary(startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()
    end.setHours(23, 59, 59, 999)

    start.setHours(0, 0, 0, 0)

    const byType = await this.prisma.transaction.groupBy({
      by: ['type'],
      where: {
        status: 'SUCCESS',
        createdAt: { gte: start, lte: end },
      },
      _sum: { feeAmount: true, amount: true },
      _count: true,
    })

    const totalRevenue = byType.reduce((s, r) => s + Number(r._sum.feeAmount || 0), 0)
    const totalVolume = byType.reduce((s, r) => s + Number(r._sum.amount || 0), 0)
    const totalTransactions = byType.reduce((s, r) => s + r._count, 0)

    const breakdown = byType
      .filter((r) => Number(r._sum.feeAmount || 0) > 0)
      .map((r) => ({
        type: r.type,
        revenue: Number(r._sum.feeAmount || 0),
        volume: Number(r._sum.amount || 0),
        count: r._count,
        percentage: totalRevenue > 0 ? Math.round((Number(r._sum.feeAmount || 0) / totalRevenue) * 10000) / 100 : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue)

    return {
      period: { start: start.toISOString(), end: end.toISOString() },
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalVolume: Math.round(totalVolume * 100) / 100,
      totalTransactions,
      breakdown,
    }
  }

  async getRevenueTimeSeries(granularity: 'day' | 'week' | 'month', startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()
    end.setHours(23, 59, 59, 999)
    start.setHours(0, 0, 0, 0)

    const dailyMetrics = await this.prisma.dailyMetric.findMany({
      where: {
        metric: 'revenue',
        dimension: 'total',
        date: { gte: start, lte: end },
      },
      orderBy: { date: 'asc' },
    })

    let data = dailyMetrics.map((m) => ({
      period: m.date.toISOString().slice(0, 10),
      revenue: m.value,
      transactionCount: m.count,
    }))

    if (granularity === 'week') {
      data = this.rollUp(data, 7)
    } else if (granularity === 'month') {
      data = this.rollUpToMonth(data)
    }

    return { granularity, data }
  }

  private rollUp(data: { period: string; revenue: number; transactionCount: number }[], days: number) {
    const result: typeof data = []
    for (let i = 0; i < data.length; i += days) {
      const chunk = data.slice(i, i + days)
      result.push({
        period: chunk[0].period,
        revenue: Math.round(chunk.reduce((s, d) => s + d.revenue, 0) * 100) / 100,
        transactionCount: chunk.reduce((s, d) => s + d.transactionCount, 0),
      })
    }
    return result
  }

  private rollUpToMonth(data: { period: string; revenue: number; transactionCount: number }[]) {
    const months: Record<string, { revenue: number; transactionCount: number }> = {}
    for (const d of data) {
      const key = d.period.slice(0, 7)
      months[key] = months[key] || { revenue: 0, transactionCount: 0 }
      months[key].revenue += d.revenue
      months[key].transactionCount += d.transactionCount
    }
    return Object.entries(months).map(([period, v]) => ({
      period,
      revenue: Math.round(v.revenue * 100) / 100,
      transactionCount: v.transactionCount,
    }))
  }

  async getRevenueByType(type: string, startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()
    end.setHours(23, 59, 59, 999)
    start.setHours(0, 0, 0, 0)

    const dailyMetrics = await this.prisma.dailyMetric.findMany({
      where: {
        metric: 'revenue',
        dimension: `type_${type.toLowerCase()}`,
        date: { gte: start, lte: end },
      },
      orderBy: { date: 'asc' },
    })

    return {
      type,
      data: dailyMetrics.map((m) => ({
        date: m.date.toISOString().slice(0, 10),
        revenue: m.value,
      })),
      total: dailyMetrics.reduce((s, m) => s + m.value, 0),
    }
  }

  async getDailyRevenueBreakdown(date?: string) {
    const targetDate = date ? new Date(date) : new Date()
    targetDate.setHours(0, 0, 0, 0)
    const nextDate = new Date(targetDate)
    nextDate.setDate(targetDate.getDate() + 1)

    const byType = await this.prisma.transaction.groupBy({
      by: ['type'],
      where: {
        status: 'SUCCESS',
        createdAt: { gte: targetDate, lt: nextDate },
      },
      _sum: { feeAmount: true, amount: true },
      _count: true,
    })

    return {
      date: targetDate.toISOString().slice(0, 10),
      totalRevenue: byType.reduce((s, r) => s + Number(r._sum.feeAmount || 0), 0),
      totalVolume: byType.reduce((s, r) => s + Number(r._sum.amount || 0), 0),
      breakdown: byType.map((r) => ({
        type: r.type,
        revenue: Number(r._sum.feeAmount || 0),
        volume: Number(r._sum.amount || 0),
        count: r._count,
      })),
    }
  }

  async getFeeRate(type: string, startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()
    end.setHours(23, 59, 59, 999)
    start.setHours(0, 0, 0, 0)

    const agg = await this.prisma.transaction.aggregate({
      where: {
        type: type as any,
        status: 'SUCCESS',
        createdAt: { gte: start, lte: end },
      },
      _sum: { feeAmount: true, amount: true },
      _count: true,
    })

    const totalAmount = Number(agg._sum.amount || 0)
    const totalFees = Number(agg._sum.feeAmount || 0)

    return {
      type,
      period: { start: start.toISOString(), end: end.toISOString() },
      transactionCount: agg._count,
      totalVolume: totalAmount,
      totalFees,
      effectiveFeeRate: totalAmount > 0 ? Math.round((totalFees / totalAmount) * 10000) / 100 : 0,
      averageFeePerTransaction: agg._count > 0 ? Math.round((totalFees / agg._count) * 100) / 100 : 0,
    }
  }
}
