import { Test, TestingModule } from '@nestjs/testing'
import { AnalyticsEventService } from '../services/analytics-event.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('AnalyticsEventService', () => {
  let service: AnalyticsEventService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      analyticsEvent: {
        createMany: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsEventService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = module.get<AnalyticsEventService>(AnalyticsEventService)
    ;(service as any).buffer = []
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('track', () => {
    it('should buffer a single event', async () => {
      const result = await service.track('user-1', {
        event: 'page_view',
        category: 'engagement',
      })

      expect(result.tracked).toBe(true)
      expect((service as any).buffer).toHaveLength(1)
      expect(prisma.analyticsEvent.createMany).not.toHaveBeenCalled()
    })

    it('should flush when buffer reaches batch size', async () => {
      prisma.analyticsEvent.createMany.mockResolvedValue({ count: 100 })

      const events = Array.from({ length: 100 }, (_, i) => ({
        event: `event_${i}`,
        category: 'test',
      }))

      for (const e of events) {
        await service.track('user-1', e)
      }

      expect(prisma.analyticsEvent.createMany).toHaveBeenCalledTimes(1)
    })

    it('should include context metadata', async () => {
      await service.track('user-1', {
        event: 'click',
        category: 'engagement',
        label: 'signup_button',
        value: 1,
        properties: { page: '/register' },
        sessionId: 'sess-1',
      }, { ip: '127.0.0.1', userAgent: 'test-agent' })

      await (service as any).flush()

      expect(prisma.analyticsEvent.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({
            userId: 'user-1',
            event: 'click',
            category: 'engagement',
            label: 'signup_button',
            value: 1,
            properties: { page: '/register' },
            sessionId: 'sess-1',
            ip: '127.0.0.1',
            userAgent: 'test-agent',
          }),
        ]),
      })
    })

    it('should track anonymous events with null userId', async () => {
      await service.track(null, {
        event: 'page_view',
        category: 'engagement',
      })

      await (service as any).flush()

      expect(prisma.analyticsEvent.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({ userId: null }),
        ]),
      })
    })

    it('should handle missing optional fields', async () => {
      await service.track('user-1', {
        event: 'page_view',
        category: 'engagement',
      })

      await (service as any).flush()

      const data = prisma.analyticsEvent.createMany.mock.calls[0][0].data[0]
      expect(data.label).toBeNull()
      expect(data.value).toBeNull()
      expect(data.sessionId).toBeNull()
      expect(data.ip).toBeNull()
      expect(data.userAgent).toBeNull()
    })
  })

  describe('trackBatch', () => {
    it('should buffer multiple events and return count', async () => {
      const result = await service.trackBatch('user-1', {
        events: [
          { event: 'click', category: 'engagement' },
          { event: 'page_view', category: 'engagement' },
        ],
      })

      expect(result.tracked).toBe(2)
      expect((service as any).buffer).toHaveLength(2)
    })

    it('should flush when batch exceeds threshold', async () => {
      prisma.analyticsEvent.createMany.mockResolvedValue({ count: 100 })

      for (let i = 0; i < 50; i++) {
        await service.track('user-1', { event: `e${i}`, category: 'test' })
      }

      expect((service as any).buffer).toHaveLength(50)

      await service.trackBatch('user-1', {
        events: Array.from({ length: 51 }, (_, i) => ({
          event: `batch_${i}`,
          category: 'test',
        })),
      })

      expect(prisma.analyticsEvent.createMany).toHaveBeenCalled()
      expect((service as any).buffer).toHaveLength(0)
    })
  })

  describe('flush', () => {
    it('should flush buffered events to database', async () => {
      prisma.analyticsEvent.createMany.mockResolvedValue({ count: 3 })

      await service.track('user-1', { event: 'e1', category: 'test' })
      await service.track('user-1', { event: 'e2', category: 'test' })
      await service.track('user-1', { event: 'e3', category: 'test' })
      await service.flush()

      expect(prisma.analyticsEvent.createMany).toHaveBeenCalledTimes(1)
      expect(prisma.analyticsEvent.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({ event: 'e1' }),
          expect.objectContaining({ event: 'e2' }),
          expect.objectContaining({ event: 'e3' }),
        ]),
      })
      expect((service as any).buffer).toHaveLength(0)
    })

    it('should not flush when buffer is empty', async () => {
      await service.flush()
      expect(prisma.analyticsEvent.createMany).not.toHaveBeenCalled()
    })

    it('should re-queue events on database failure', async () => {
      prisma.analyticsEvent.createMany.mockRejectedValue(new Error('DB error'))

      await service.track('user-1', { event: 'test', category: 'test' })
      expect((service as any).buffer).toHaveLength(1)

      await service.flush()

      expect((service as any).buffer).toHaveLength(1)
    })
  })

  describe('getEvents', () => {
    const mockEvents = [
      { id: '1', event: 'page_view', category: 'engagement', timestamp: new Date() },
      { id: '2', event: 'click', category: 'engagement', timestamp: new Date() },
    ]

    it('should return paginated events with meta', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue(mockEvents)
      prisma.analyticsEvent.count.mockResolvedValue(2)

      const result = await service.getEvents({ page: 1, limit: 20 })

      expect(result.data).toHaveLength(2)
      expect(result.meta.total).toBe(2)
      expect(result.meta.page).toBe(1)
      expect(result.meta.limit).toBe(20)
      expect(result.meta.totalPages).toBe(1)
    })

    it('should filter by event name', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue([])
      prisma.analyticsEvent.count.mockResolvedValue(0)

      await service.getEvents({ event: 'page_view' })

      expect(prisma.analyticsEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ event: 'page_view' }),
        }),
      )
    })

    it('should filter by category', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue([])
      prisma.analyticsEvent.count.mockResolvedValue(0)

      await service.getEvents({ category: 'auth' })

      expect(prisma.analyticsEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ category: 'auth' }),
        }),
      )
    })

    it('should filter by userId', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue([])
      prisma.analyticsEvent.count.mockResolvedValue(0)

      await service.getEvents({ userId: 'user-1' })

      expect(prisma.analyticsEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: 'user-1' }),
        }),
      )
    })

    it('should filter by date range', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue([])
      prisma.analyticsEvent.count.mockResolvedValue(0)

      await service.getEvents({ startDate: '2026-01-01', endDate: '2026-06-22' })

      expect(prisma.analyticsEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            timestamp: { gte: expect.any(Date), lte: expect.any(Date) },
          }),
        }),
      )
    })

    it('should compute correct totalPages', async () => {
      prisma.analyticsEvent.findMany.mockResolvedValue(mockEvents)
      prisma.analyticsEvent.count.mockResolvedValue(45)

      const result = await service.getEvents({ page: 2, limit: 20 })

      expect(result.meta.total).toBe(45)
      expect(result.meta.page).toBe(2)
      expect(result.meta.totalPages).toBe(3)
    })
  })

  describe('getEventStats', () => {
    it('should return count and unique users count', async () => {
      prisma.analyticsEvent.count.mockResolvedValue(50)
      prisma.analyticsEvent.groupBy.mockResolvedValue([
        { userId: 'user-1', _count: true },
        { userId: 'user-2', _count: true },
        { userId: 'user-3', _count: true },
      ])

      const result = await service.getEventStats('page_view')

      expect(result.event).toBe('page_view')
      expect(result.count).toBe(50)
      expect(result.uniqueUsers).toBe(3)
    })

    it('should filter by date range', async () => {
      prisma.analyticsEvent.count.mockResolvedValue(0)
      prisma.analyticsEvent.groupBy.mockResolvedValue([])

      await service.getEventStats('page_view', '2026-01-01', '2026-06-22')

      expect(prisma.analyticsEvent.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            event: 'page_view',
            timestamp: { gte: expect.any(Date), lte: expect.any(Date) },
          }),
        }),
      )
    })

    it('should return zero for non-existent event', async () => {
      prisma.analyticsEvent.count.mockResolvedValue(0)
      prisma.analyticsEvent.groupBy.mockResolvedValue([])

      const result = await service.getEventStats('nonexistent')

      expect(result.count).toBe(0)
      expect(result.uniqueUsers).toBe(0)
    })
  })

  describe('getEventCategories', () => {
    it('should return categories sorted by count descending', async () => {
      prisma.analyticsEvent.groupBy.mockResolvedValue([
        { category: 'engagement', _count: { id: 100 } },
        { category: 'auth', _count: { id: 50 } },
        { category: 'payment', _count: { id: 25 } },
      ])

      const result = await service.getEventCategories()

      expect(result).toHaveLength(3)
      expect(result[0]).toEqual({ category: 'engagement', count: 100 })
      expect(result[1]).toEqual({ category: 'auth', count: 50 })
    })

    it('should return empty array when no events', async () => {
      prisma.analyticsEvent.groupBy.mockResolvedValue([])

      const result = await service.getEventCategories()

      expect(result).toEqual([])
    })
  })

  describe('getEventNames', () => {
    it('should return event names grouped by category', async () => {
      prisma.analyticsEvent.groupBy.mockResolvedValue([
        { event: 'page_view', category: 'engagement', _count: { id: 100 } },
        { event: 'login', category: 'auth', _count: { id: 50 } },
      ])

      const result = await service.getEventNames()

      expect(result).toHaveLength(2)
      expect(result[0]).toEqual({ event: 'page_view', category: 'engagement', count: 100 })
    })

    it('should filter by category', async () => {
      prisma.analyticsEvent.groupBy.mockResolvedValue([])

      await service.getEventNames('auth')

      expect(prisma.analyticsEvent.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { category: 'auth' },
        }),
      )
    })
  })
})
