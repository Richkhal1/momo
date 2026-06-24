import { Test, TestingModule } from '@nestjs/testing'
import { NotificationService } from '../notification.service'
import { NotificationTemplateService } from '../notification-template.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { NotificationChannel, NotificationStatus } from '@prisma/client'

describe('NotificationService', () => {
  let service: NotificationService
  let prisma: any
  let mockAdapter: any
  let mockTemplateService: any

  beforeEach(async () => {
    prisma = {
      notification: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      notificationDelivery: {
        create: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    }
    mockTemplateService = {
      findById: jest.fn().mockResolvedValue(null),
      render: jest.fn(),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationTemplateService, useValue: mockTemplateService },
      ],
    }).compile()

    service = module.get<NotificationService>(NotificationService)

    mockAdapter = {
      channel: NotificationChannel.EMAIL,
      send: jest.fn(),
    }
    service.registerAdapter(mockAdapter)
  })

  describe('send', () => {
    it('should create notification and dispatch immediately', async () => {
      const notification = { id: 'notif-1', channel: NotificationChannel.EMAIL, userId: 'user-1', subject: 'Test', body: 'Hello', metadata: {}, status: NotificationStatus.PENDING }
      prisma.notification.create.mockResolvedValue(notification)
      prisma.notification.findUnique.mockResolvedValue(notification)
      prisma.user.findUnique.mockResolvedValue({ email: 'user@test.com', phone: '+233501234567' })
      mockAdapter.send.mockResolvedValue({ success: true, provider: 'smtp', providerMessageId: 'msg-1' })
      prisma.notificationDelivery.create.mockResolvedValue({ id: 'del-1' })
      prisma.notification.update.mockResolvedValue({})

      const result = await service.send({
        userId: 'user-1',
        channel: NotificationChannel.EMAIL,
        title: 'Test',
        body: 'Hello',
      })
      expect(result.status).toBe(NotificationStatus.SENT)
      expect(result.deliveryId).toBe('del-1')
    })

    it('should schedule notification when scheduledAt provided', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-2', channel: NotificationChannel.EMAIL })
      const future = new Date(Date.now() + 86_400_000).toISOString()
      const result = await service.send({
        userId: 'user-1',
        channel: NotificationChannel.EMAIL,
        title: 'Scheduled',
        body: 'Later',
        scheduledAt: future,
      })
      expect(result.status).toBe(NotificationStatus.SCHEDULED)
      expect(prisma.notification.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: NotificationStatus.SCHEDULED }) }),
      )
    })

    it('should render template if templateId provided', async () => {
      const mockTemplate = { id: 'tpl-1', name: 'welcome', channel: NotificationChannel.EMAIL, body: 'Hello {{name}}', subject: 'Welcome', variables: ['name'] }
      const renderTemplateService = {
        findById: jest.fn().mockResolvedValue(mockTemplate),
        render: jest.fn().mockReturnValue({ subject: 'Welcome Alice', body: 'Hello Alice' }),
      }
      const mod = await Test.createTestingModule({
        providers: [
          NotificationService,
          { provide: PrismaService, useValue: prisma },
          { provide: NotificationTemplateService, useValue: renderTemplateService },
        ],
      }).compile()
      const svc = mod.get<NotificationService>(NotificationService)
      svc.registerAdapter(mockAdapter)

      const notification = { id: 'notif-3', channel: NotificationChannel.EMAIL, userId: 'user-1', subject: 'Welcome Alice', body: 'Hello Alice', metadata: {} }
      prisma.notification.create.mockResolvedValue(notification)
      prisma.notification.findUnique.mockResolvedValue(notification)
      prisma.user.findUnique.mockResolvedValue({ email: 'alice@test.com' })
      mockAdapter.send.mockResolvedValue({ success: true, provider: 'smtp', providerMessageId: 'msg-3' })
      prisma.notificationDelivery.create.mockResolvedValue({ id: 'del-3' })
      prisma.notification.update.mockResolvedValue({})

      const result = await svc.send({
        userId: 'user-1',
        channel: NotificationChannel.EMAIL,
        title: 'Welcome',
        body: '',
        templateId: 'tpl-1',
        templateVariables: { name: 'Alice' },
      })
      expect(result.status).toBe(NotificationStatus.SENT)
    })

    it('should return failed when no adapter registered', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-4', channel: NotificationChannel.PUSH })
      prisma.notification.findUnique.mockResolvedValue(null)
      prisma.notification.update.mockResolvedValue({})
      prisma.notificationDelivery.create.mockResolvedValue({ id: 'del-4' })

      const result = await service.send({
        userId: 'user-1',
        channel: NotificationChannel.PUSH,
        title: 'Push',
        body: 'Test',
      })
      expect(result.status).toBe(NotificationStatus.FAILED)
    })
  })

  describe('dispatch', () => {
    it('should return failed if notification not found', async () => {
      prisma.notification.findUnique.mockResolvedValue(null)
      const result = await service.dispatch('not-missing', NotificationChannel.EMAIL)
      expect(result.status).toBe(NotificationStatus.FAILED)
      expect(result.error).toBe('Notification not found')
    })

    it('should return failed if user has no email for EMAIL channel', async () => {
      prisma.notification.findUnique.mockResolvedValue({ id: 'notif-5', userId: 'user-1', channel: NotificationChannel.EMAIL, subject: null, body: 'Test', metadata: null })
      prisma.user.findUnique.mockResolvedValue({ email: null })
      prisma.notification.update.mockResolvedValue({})
      prisma.notificationDelivery.create.mockResolvedValue({})

      const result = await service.dispatch('notif-5', NotificationChannel.EMAIL)
      expect(result.status).toBe(NotificationStatus.FAILED)
      expect(result.error).toContain('No contact info')
    })
  })
})
