import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { NotificationTemplateService } from '../notification-template.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { NotificationChannel } from '@prisma/client'

describe('NotificationTemplateService', () => {
  let service: NotificationTemplateService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      notificationTemplate: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationTemplateService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()
    service = module.get<NotificationTemplateService>(NotificationTemplateService)
  })

  describe('create', () => {
    it('should create a template', async () => {
      const input = { name: 'welcome', channel: NotificationChannel.EMAIL, subject: 'Welcome {{name}}', body: 'Hello {{name}}!', variables: ['name'] }
      prisma.notificationTemplate.create.mockResolvedValue({ id: 'tpl-1', ...input })
      const result = await service.create(input)
      expect(result.id).toBe('tpl-1')
      expect(prisma.notificationTemplate.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({ name: 'welcome', channel: NotificationChannel.EMAIL }),
      }))
    })
  })

  describe('render', () => {
    it('should render template with variables', () => {
      const template = { name: 'test', channel: NotificationChannel.SMS, subject: 'Hi {{name}}', body: 'Hello {{name}}, your code is {{code}}', variables: ['name', 'code'] } as any
      const result = service.render(template, { name: 'Alice', code: '1234' })
      expect(result.body).toBe('Hello Alice, your code is 1234')
      expect(result.subject).toBe('Hi Alice')
    })

    it('should handle missing subject', () => {
      const template = { name: 'test', channel: NotificationChannel.SMS, subject: null, body: 'Hello {{name}}', variables: ['name'] } as any
      const result = service.render(template, { name: 'Bob' })
      expect(result.body).toBe('Hello Bob')
      expect(result.subject).toBeUndefined()
    })

    it('should cache compiled templates', () => {
      const template = { name: 'cached', channel: NotificationChannel.EMAIL, subject: null, body: 'Value: {{x}}', variables: ['x'] } as any
      const r1 = service.render(template, { x: '1' })
      const r2 = service.render(template, { x: '2' })
      expect(r1.body).toBe('Value: 1')
      expect(r2.body).toBe('Value: 2')
    })
  })

  describe('findAll', () => {
    it('should return templates filtered by channel', async () => {
      prisma.notificationTemplate.findMany.mockResolvedValue([{ id: 'tpl-1', name: 'test' }])
      const result = await service.findAll(NotificationChannel.EMAIL)
      expect(result).toHaveLength(1)
      expect(prisma.notificationTemplate.findMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({ channel: NotificationChannel.EMAIL, isActive: true }),
      }))
    })
  })
})
