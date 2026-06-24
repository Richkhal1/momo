import { Test, TestingModule } from '@nestjs/testing'
import { NotificationRetryService } from '../notification-retry.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { ConfigService } from '@nestjs/config'
import { NotificationChannel, NotificationStatus } from '@prisma/client'

describe('NotificationRetryService', () => {
  let service: NotificationRetryService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      notificationDelivery: {
        findMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      notification: {
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationRetryService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: any) => {
              const config: any = {
                'notifications.retryMaxAttempts': 3,
                'notifications.retryBaseDelayMs': 60_000,
                'notifications.retryMaxDelayMs': 3_600_000,
                'notifications.retryBackoffFactor': 2,
              }
              return config[key] !== undefined ? config[key] : defaultValue
            }),
          },
        },
      ],
    }).compile()
    service = module.get<NotificationRetryService>(NotificationRetryService)
  })

  describe('getNextRetryDelay', () => {
    it('should return exponential backoff delays', () => {
      expect(service.getNextRetryDelay(0)).toBe(60_000)
      expect(service.getNextRetryDelay(1)).toBe(120_000)
      expect(service.getNextRetryDelay(2)).toBe(240_000)
    })

    it('should cap at max delay', () => {
      const delays = [service.getNextRetryDelay(6), service.getNextRetryDelay(10)]
      delays.forEach((d) => expect(d).toBeLessThanOrEqual(3_600_000))
    })
  })

  describe('shouldRetry', () => {
    it('should allow retry within max attempts', () => {
      expect(service.shouldRetry(0)).toBe(true)
      expect(service.shouldRetry(2)).toBe(true)
      expect(service.shouldRetry(3)).toBe(false)
    })
  })

  describe('getFallbackChannels', () => {
    it('should return SMS and EMAIL as fallbacks for WhatsApp', () => {
      const fallbacks = service.getFallbackChannels(NotificationChannel.WHATSAPP)
      expect(fallbacks).toContain(NotificationChannel.SMS)
      expect(fallbacks).toContain(NotificationChannel.EMAIL)
    })

    it('should return empty array for IN_APP', () => {
      expect(service.getFallbackChannels(NotificationChannel.IN_APP)).toEqual([])
    })
  })

  describe('processRetries', () => {
    it('should return 0 when no deliveries due', async () => {
      prisma.notificationDelivery.findMany.mockResolvedValue([])
      const result = await service.processRetries(new Map())
      expect(result).toBe(0)
    })

    it('should retry and update delivery on success', async () => {
      const delivery = {
        id: 'del-1',
        notificationId: 'notif-1',
        channel: NotificationChannel.EMAIL,
        attemptCount: 1,
        notification: { userId: 'user-1', subject: 'Test', body: 'Hello', metadata: {} },
      }
      prisma.notificationDelivery.findMany.mockResolvedValue([delivery])
      prisma.notificationDelivery.update.mockResolvedValue({})
      prisma.notification.update.mockResolvedValue({})

      const adapterMap = new Map()
      adapterMap.set(NotificationChannel.EMAIL, {
        channel: NotificationChannel.EMAIL,
        send: jest.fn().mockResolvedValue({ success: true, provider: 'smtp', providerMessageId: 'msg-1' }),
      })

      const result = await service.processRetries(adapterMap)
      expect(result).toBe(1)
      expect(prisma.notificationDelivery.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'del-1' }, data: expect.objectContaining({ status: NotificationStatus.SENT }) }),
      )
    })
  })
})
