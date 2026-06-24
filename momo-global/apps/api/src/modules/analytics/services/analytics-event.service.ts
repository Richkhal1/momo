import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TrackEventDto, BatchEventDto } from '../dto'

@Injectable()
export class AnalyticsEventService {
  private readonly logger = new Logger(AnalyticsEventService.name)
  private buffer: any[] = []
  private flushTimer: ReturnType<typeof setInterval> | null = null
  private readonly FLUSH_INTERVAL = 5000
  private readonly FLUSH_BATCH_SIZE = 100

  constructor(private readonly prisma: PrismaService) {
    this.startAutoFlush()
  }

  private startAutoFlush() {
    this.flushTimer = setInterval(() => this.flush(), this.FLUSH_INTERVAL)
    if (this.flushTimer && typeof this.flushTimer === 'object' && 'unref' in this.flushTimer) {
      (this.flushTimer as any).unref()
    }
  }

  async track(userId: string | null, dto: TrackEventDto, context?: { ip?: string; userAgent?: string }) {
    const event = {
      userId,
      event: dto.event,
      category: dto.category,
      label: dto.label || null,
      value: dto.value ?? null,
      properties: dto.properties || undefined,
      ip: context?.ip || null,
      userAgent: context?.userAgent || null,
      sessionId: dto.sessionId || null,
      timestamp: new Date(),
    }

    this.buffer.push(event)
    if (this.buffer.length >= this.FLUSH_BATCH_SIZE) {
      await this.flush()
    }

    return { tracked: true }
  }

  async trackBatch(userId: string | null, dto: BatchEventDto, context?: { ip?: string; userAgent?: string }) {
    const events = dto.events.map((e) => ({
      userId,
      event: e.event,
      category: e.category,
      label: e.label || null,
      value: e.value ?? null,
      properties: e.properties || undefined,
      ip: context?.ip || null,
      userAgent: context?.userAgent || null,
      sessionId: e.sessionId || null,
      timestamp: new Date(),
    }))

    this.buffer.push(...events)
    if (this.buffer.length >= this.FLUSH_BATCH_SIZE) {
      await this.flush()
    }

    return { tracked: events.length }
  }

  async flush() {
    if (this.buffer.length === 0) return
    const events = this.buffer.splice(0)
    try {
      await this.prisma.analyticsEvent.createMany({ data: events })
      this.logger.debug(`Flushed ${events.length} analytics events`)
    } catch (error: any) {
      this.logger.error(`Failed to flush analytics events: ${error.message}`)
      this.buffer.unshift(...events)
    }
  }

  async getEvents(query: {
    event?: string
    category?: string
    userId?: string
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }) {
    const where: any = {}
    if (query.event) where.event = query.event
    if (query.category) where.category = query.category
    if (query.userId) where.userId = query.userId
    if (query.startDate || query.endDate) {
      where.timestamp = {}
      if (query.startDate) where.timestamp.gte = new Date(query.startDate)
      if (query.endDate) where.timestamp.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 50)
    const take = query.limit || 50

    const [events, total] = await Promise.all([
      this.prisma.analyticsEvent.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip,
        take,
      }),
      this.prisma.analyticsEvent.count({ where }),
    ])

    return {
      data: events,
      meta: { total, page: query.page || 1, limit: query.limit || 50, totalPages: Math.ceil(total / (query.limit || 50)) },
    }
  }

  async getEventStats(event: string, startDate?: string, endDate?: string) {
    const where: any = { event }
    if (startDate || endDate) {
      where.timestamp = {}
      if (startDate) where.timestamp.gte = new Date(startDate)
      if (endDate) where.timestamp.lte = new Date(endDate)
    }

    const [count, uniqueUsers] = await Promise.all([
      this.prisma.analyticsEvent.count({ where }),
      this.prisma.analyticsEvent.groupBy({
        by: ['userId'],
        where,
        _count: true,
      }),
    ])

    return { event, count, uniqueUsers: uniqueUsers.length }
  }

  async getEventCategories() {
    const results = await this.prisma.analyticsEvent.groupBy({
      by: ['category'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    })
    return results.map((r) => ({ category: r.category, count: r._count.id }))
  }

  async getEventNames(category?: string) {
    const where: any = {}
    if (category) where.category = category
    const results = await this.prisma.analyticsEvent.groupBy({
      by: ['event', 'category'],
      where,
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    })
    return results.map((r) => ({ event: r.event, category: r.category, count: r._count.id }))
  }

  onModuleDestroy() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer)
      this.flushTimer = null
    }
  }
}
