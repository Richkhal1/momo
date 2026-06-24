import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { EmailChannelService } from '../channels/email/email-channel.service'
import { NotificationChannel } from '@prisma/client'

jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'msg-123', accepted: ['user@test.com'], rejected: [] }),
  }),
}))

describe('EmailChannelService', () => {
  let service: EmailChannelService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailChannelService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: any = {
                'email.host': 'smtp.test.com',
                'email.port': 587,
                'email.secure': false,
                'email.user': 'user',
                'email.pass': 'pass',
                'email.fromName': 'Test',
                'email.fromAddress': 'test@test.com',
              }
              return map[key]
            }),
          },
        },
      ],
    }).compile()
    service = module.get<EmailChannelService>(EmailChannelService)
  })

  it('should be EMAIL channel', () => {
    expect(service.channel).toBe(NotificationChannel.EMAIL)
  })

  it('should send email successfully', async () => {
    const result = await service.send('user@test.com', 'Subject', 'Body text')
    expect(result.success).toBe(true)
    expect(result.provider).toBe('smtp')
    expect(result.providerMessageId).toBe('msg-123')
  })

  it('should return error on failure', async () => {
    const nodemailer = require('nodemailer')
    nodemailer.createTransport().sendMail.mockRejectedValue(new Error('Connection refused'))

    const result = await service.send('user@test.com', 'Subject', 'Body text')
    expect(result.success).toBe(false)
    expect(result.error).toBe('Connection refused')
  })
})
