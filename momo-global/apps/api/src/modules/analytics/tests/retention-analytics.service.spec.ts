import { Test, TestingModule } from '@nestjs/testing'
import { RetentionAnalyticsService } from '../services/retention-analytics.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('RetentionAnalyticsService', () => {
  let service: RetentionAnalyticsService
  let prisma: any

  const mockCohortDate = new Date('2026-06-15T00:00:00Z')

  beforeEach(async () => {
    prisma = {
      user: {
        count: jest.fn(),
      },
      userSession: {
        groupBy: jest.fn(),
      },
      retentionCohort: {
        findMany: jest.fn(),
        groupBy: jest.fn(),
        upsert: jest.fn(),
      },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RetentionAnalyticsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = module.get<RetentionAnalyticsService>(RetentionAnalyticsService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('computeCohort', () => {
    it('should compute retention for a cohort', async () => {
      prisma.user.count.mockResolvedValue(100)
      prisma.userSession.groupBy.mockResolvedValue([
        { userId: 'u1', _count: { sessionId: 1 } },
        { userId: 'u2', _count: { sessionId: 1 } },
        { userId: 'u3', _count: { sessionId: 1 } },
        { userId: 'u4', _count: { sessionId: 1 } },
        { userId: 'u5', _count: { sessionId: 1 } },
      ])
      prisma.retentionCohort.upsert.mockResolvedValue({})

      await (service as any).computeCohort(mockCohortDate, 7)

      expect(prisma.retentionCohort.upsert).toHaveBeenCalledWith({
        where: { cohortDate_period: { cohortDate: expect.any(Date), period: 7 } },
        create: expect.objectContaining({
          period: 7,
          totalUsers: 100,
          retainedUsers: 5,
          retentionRate: 5,
        }),
        update: expect.objectContaining({
          totalUsers: 100,
          retainedUsers: 5,
          retentionRate: 5,
        }),
      })
    })

    it('should compute retention rate correctly', async () => {
      prisma.user.count.mockResolvedValue(200)
      prisma.userSession.groupBy.mockResolvedValue(
        Array.from({ length: 45 }, (_, i) => ({
          userId: `u${i}`,
          _count: { sessionId: 1 },
        })),
      )
      prisma.retentionCohort.upsert.mockResolvedValue({})

      await (service as any).computeCohort(mockCohortDate, 30)

      expect(prisma.retentionCohort.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            totalUsers: 200,
            retainedUsers: 45,
            retentionRate: 22.5,
          }),
        }),
      )
    })

    it('should skip when no users in cohort', async () => {
      prisma.user.count.mockResolvedValue(0)

      await (service as any).computeCohort(mockCohortDate, 7)

      expect(prisma.retentionCohort.upsert).not.toHaveBeenCalled()
    })

    it('should skip when no retained users', async () => {
      prisma.user.count.mockResolvedValue(50)
      prisma.userSession.groupBy.mockResolvedValue([])
      prisma.retentionCohort.upsert.mockResolvedValue({})

      await (service as any).computeCohort(mockCohortDate, 7)

      expect(prisma.retentionCohort.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            totalUsers: 50,
            retainedUsers: 0,
            retentionRate: 0,
          }),
        }),
      )
    })
  })

  describe('computeRetentionCohorts', () => {
    it('should compute all retention periods', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.userSession.groupBy.mockResolvedValue([])

      await service.computeRetentionCohorts()

      expect(prisma.user.count).toHaveBeenCalledTimes(5)
    })

    it('should handle errors for individual periods', async () => {
      prisma.user.count
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(100)
        .mockRejectedValueOnce(new Error('DB error'))
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(100)
      prisma.userSession.groupBy.mockResolvedValue([])
      prisma.retentionCohort.upsert.mockResolvedValue({})

      await service.computeRetentionCohorts()

      expect(prisma.retentionCohort.upsert).toHaveBeenCalledTimes(4)
    })
  })

  describe('getRetentionData', () => {
    it('should return cohort data with default periods', async () => {
      const mockCohorts = [
        { cohortDate: mockCohortDate, period: 1, totalUsers: 100, retainedUsers: 60, retentionRate: 60 },
        { cohortDate: mockCohortDate, period: 7, totalUsers: 100, retainedUsers: 40, retentionRate: 40 },
      ]
      prisma.retentionCohort.findMany.mockResolvedValue(mockCohorts)

      const result = await service.getRetentionData({})

      expect(result.periods).toEqual([1, 7, 30, 60, 90])
      expect(result.cohorts).toHaveLength(1)
      expect(result.cohorts[0].d1.retentionRate).toBe(60)
      expect(result.cohorts[0].d7.retentionRate).toBe(40)
      expect(result.summary).toBeDefined()
    })

    it('should return cohort data with custom periods', async () => {
      prisma.retentionCohort.findMany.mockResolvedValue([])

      const result = await service.getRetentionData({ periods: [1, 30] })

      expect(result.periods).toEqual([1, 30])
    })

    it('should compute summary correctly', async () => {
      const mockCohorts = [
        { cohortDate: new Date('2026-06-01'), period: 7, totalUsers: 100, retainedUsers: 40, retentionRate: 40 },
        { cohortDate: new Date('2026-06-08'), period: 7, totalUsers: 100, retainedUsers: 50, retentionRate: 50 },
      ]
      prisma.retentionCohort.findMany.mockResolvedValue(mockCohorts)

      const result = await service.getRetentionData({ periods: [7] })

      expect(result.summary.d7.avgRetention).toBe(45)
      expect(result.summary.d7.minRetention).toBe(40)
      expect(result.summary.d7.maxRetention).toBe(50)
    })

    it('should filter by date range', async () => {
      prisma.retentionCohort.findMany.mockResolvedValue([])

      await service.getRetentionData({ startDate: '2026-06-01', endDate: '2026-06-30' })

      expect(prisma.retentionCohort.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            cohortDate: {
              gte: expect.any(Date),
              lte: expect.any(Date),
            },
          }),
        }),
      )
    })
  })

  describe('getLatestCohorts', () => {
    it('should return latest cohorts with retention data', async () => {
      prisma.retentionCohort.groupBy.mockResolvedValue([
        { cohortDate: mockCohortDate, _count: { id: 5 } },
      ])
      prisma.retentionCohort.findMany.mockResolvedValue([
        { cohortDate: mockCohortDate, period: 1, totalUsers: 100, retainedUsers: 60, retentionRate: 60 },
        { cohortDate: mockCohortDate, period: 7, totalUsers: 100, retainedUsers: 40, retentionRate: 40 },
      ])

      const result = await service.getLatestCohorts(5)

      expect(result).toHaveLength(1)
      expect(result[0].cohortDate).toBe('2026-06-15')
      expect(result[0].totalUsers).toBe(100)
      expect(result[0].retention.d1).toBe(60)
      expect(result[0].retention.d7).toBe(40)
    })

    it('should return empty array when no cohorts exist', async () => {
      prisma.retentionCohort.groupBy.mockResolvedValue([])

      const result = await service.getLatestCohorts()

      expect(result).toEqual([])
    })
  })

  describe('runBackfill', () => {
    it('should backfill retention cohorts for date range', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.userSession.groupBy.mockResolvedValue([])

      const result = await service.runBackfill('2026-06-20', '2026-06-21')

      expect(result.backfilledDays).toBe(2)
    })

    it('should compute all periods for each day', async () => {
      prisma.user.count.mockResolvedValue(0)
      prisma.userSession.groupBy.mockResolvedValue([])

      await service.runBackfill('2026-06-20', '2026-06-20')

      expect(prisma.user.count).toHaveBeenCalledTimes(5)
    })
  })
})
