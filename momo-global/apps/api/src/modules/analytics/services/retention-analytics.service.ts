import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class RetentionAnalyticsService implements OnModuleInit {
  private readonly logger = new Logger(RetentionAnalyticsService.name)
  private readonly RETENTION_PERIODS = [1, 7, 30, 60, 90]
  private dailyTimer: ReturnType<typeof setInterval> | null = null

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    const now = new Date()
    const at3am = new Date(now)
    at3am.setDate(at3am.getDate() + 1)
    at3am.setHours(3, 0, 0, 0)
    const msUntil3am = at3am.getTime() - now.getTime()
    setTimeout(() => {
      this.computeRetentionCohorts()
      this.dailyTimer = setInterval(() => this.computeRetentionCohorts(), 24 * 60 * 60 * 1000)
    }, msUntil3am > 0 ? msUntil3am : msUntil3am + 86400000)
    this.logger.log('Retention cohort computation scheduled daily at 3am')
  }

  async computeRetentionCohorts() {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const periods = this.RETENTION_PERIODS

    for (const period of periods) {
      const cohortDate = new Date(today)
      cohortDate.setDate(today.getDate() - period)

      try {
        await this.computeCohort(cohortDate, period)
      } catch (error: any) {
        this.logger.error(`Failed to compute cohort ${cohortDate.toISOString().slice(0, 10)} period ${period}: ${error.message}`)
      }
    }

    this.logger.log(`Retention cohorts computed for ${today.toISOString().slice(0, 10)}`)
  }

  async computeCohort(cohortDate: Date, period: number) {
    const cohortStart = new Date(cohortDate)
    cohortStart.setHours(0, 0, 0, 0)
    const cohortEnd = new Date(cohortStart)
    cohortEnd.setDate(cohortStart.getDate() + 1)

    const totalUsers = await this.prisma.user.count({
      where: {
        createdAt: { gte: cohortStart, lt: cohortEnd },
        isActive: true,
        deletedAt: null,
      },
    })

    if (totalUsers === 0) return

    const retentionDate = new Date(cohortStart)
    retentionDate.setDate(cohortStart.getDate() + period)

    const activeUsers = await this.prisma.userSession.groupBy({
      by: ['userId'],
      where: {
        startedAt: { gte: retentionDate, lt: new Date(retentionDate.getTime() + 86400000) },
        user: {
          createdAt: { gte: cohortStart, lt: cohortEnd },
          isActive: true,
          deletedAt: null,
        },
      },
      _count: { sessionId: true },
    })

    const retainedUsers = activeUsers.length
    const retentionRate = totalUsers > 0 ? (retainedUsers / totalUsers) * 100 : 0

    await this.prisma.retentionCohort.upsert({
      where: { cohortDate_period: { cohortDate: cohortStart, period } },
      create: {
        cohortDate: cohortStart,
        period,
        totalUsers,
        retainedUsers,
        retentionRate: Math.round(retentionRate * 100) / 100,
      },
      update: {
        totalUsers,
        retainedUsers,
        retentionRate: Math.round(retentionRate * 100) / 100,
        computedAt: new Date(),
      },
    })

    this.logger.debug(`Cohort ${cohortStart.toISOString().slice(0, 10)} D+${period}: ${retentionRate.toFixed(1)}% (${retainedUsers}/${totalUsers})`)
  }

  async getRetentionData(query: { startDate?: string; endDate?: string; periods?: number[] }) {
    const periods = query.periods || this.RETENTION_PERIODS
    const where: any = { period: { in: periods } }
    if (query.startDate || query.endDate) {
      where.cohortDate = {}
      if (query.startDate) where.cohortDate.gte = new Date(query.startDate)
      if (query.endDate) where.cohortDate.lte = new Date(query.endDate)
    }

    const cohorts = await this.prisma.retentionCohort.findMany({
      where,
      orderBy: [{ cohortDate: 'asc' }, { period: 'asc' }],
    })

    const cohortsByDate: Record<string, any> = {}
    for (const c of cohorts) {
      const key = c.cohortDate.toISOString().slice(0, 10)
      if (!cohortsByDate[key]) {
        cohortsByDate[key] = { cohortDate: key, totalUsers: c.totalUsers }
      }
      cohortsByDate[key][`d${c.period}`] = {
        retainedUsers: c.retainedUsers,
        retentionRate: c.retentionRate,
      }
    }

    const cohortDates = Object.keys(cohortsByDate).sort()

    return {
      periods,
      cohorts: cohortDates.map((key) => cohortsByDate[key]),
      summary: this.computeRetentionSummary(cohorts, periods),
    }
  }

  private computeRetentionSummary(cohorts: any[], periods: number[]) {
    const summary: Record<string, { avgRetention: number; minRetention: number; maxRetention: number }> = {}
    for (const period of periods) {
      const pCohorts = cohorts.filter((c) => c.period === period)
      if (pCohorts.length === 0) continue
      const rates = pCohorts.map((c) => c.retentionRate)
      summary[`d${period}`] = {
        avgRetention: Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 100) / 100,
        minRetention: Math.round(Math.min(...rates) * 100) / 100,
        maxRetention: Math.round(Math.max(...rates) * 100) / 100,
      }
    }
    return summary
  }

  async getLatestCohorts(limit = 10) {
    const dates = await this.prisma.retentionCohort.groupBy({
      by: ['cohortDate'],
      orderBy: { cohortDate: 'desc' },
      _count: { id: true },
      take: limit,
    })

    const result = []
    for (const d of dates) {
      const cohorts = await this.prisma.retentionCohort.findMany({
        where: { cohortDate: d.cohortDate },
        orderBy: { period: 'asc' },
      })
      result.push({
        cohortDate: d.cohortDate.toISOString().slice(0, 10),
        totalUsers: cohorts[0]?.totalUsers || 0,
        retention: cohorts.reduce((acc: any, c) => {
          acc[`d${c.period}`] = c.retentionRate
          return acc
        }, {} as Record<string, number>),
      })
    }

    return result
  }

  async runBackfill(startDate: string, endDate?: string) {
    const start = new Date(startDate)
    const end = endDate ? new Date(endDate) : new Date()
    const days: Date[] = []

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d))
    }

    this.logger.log(`Backfilling retention cohorts for ${days.length} days...`)
    for (const day of days) {
      day.setHours(0, 0, 0, 0)
      for (const period of this.RETENTION_PERIODS) {
        await this.computeCohort(day, period)
      }
    }
    this.logger.log(`Retention backfill complete for ${days.length} days`)
    return { backfilledDays: days.length }
  }
}
