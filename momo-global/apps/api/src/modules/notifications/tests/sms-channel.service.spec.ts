import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { SmsChannelService } from '../channels/sms/sms-channel.service'
import { NotificationChannel } from '@prisma/client'

describe('SmsChannelService', () => {
  let service: SmsChannelService
  let configService: ConfigService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SmsChannelService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: any = {
                'twilio.accountSid': 'AC-test',
                'twilio.authToken': 'token-test',
                'twilio.smsFrom': '+1234567890',
              }
              return map[key]
            }),
          },
        },
      ],
    }).compile()

    service = module.get<SmsChannelService>(SmsChannelService)
  })

  describe('channel', () => {
    it('should be SMS', () => {
      expect(service.channel).toBe(NotificationChannel.SMS)
    })
  })

  describe('send', () => {
    it('should send SMS successfully', async () => {
      const mockMessage = { sid: 'SM-test', status: 'sent', direction: 'outbound-api' }
      const mockCreate = jest.fn().mockResolvedValue(mockMessage)
      ;(service as any).twilioClient = { messages: { create: mockCreate } }

      const result = await service.send('+233501234567', undefined, 'Your code is 1234')
      expect(result.success).toBe(true)
      expect(result.provider).toBe('twilio')
      expect(result.providerMessageId).toBe('SM-test')
      expect(mockCreate).toHaveBeenCalledWith({ body: 'Your code is 1234', from: '+1234567890', to: '+233501234567' })
    })

    it('should return error when Twilio not configured', async () => {
      ;(service as any).twilioClient = null
      const result = await service.send('+233501234567', undefined, 'Test')
      expect(result.success).toBe(false)
      expect(result.error).toBe('Twilio not configured')
    })

    it('should handle twilio errors', async () => {
      const mockCreate = jest.fn().mockRejectedValue(new Error('Invalid phone number'))
      ;(service as any).twilioClient = { messages: { create: mockCreate } }

      const result = await service.send('invalid', undefined, 'Test')
      expect(result.success).toBe(false)
      expect(result.error).toBe('Invalid phone number')
    })
  })
})
