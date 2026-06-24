import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NotificationChannelAdapter } from '../channel.interface'
import { ChannelSendResult } from '../../interfaces/notification.interface'
import { NotificationChannel } from '@prisma/client'

@Injectable()
export class SmsChannelService implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.SMS
  private readonly logger = new Logger(SmsChannelService.name)
  private twilioClient: any

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get<string>('twilio.accountSid')
    const authToken = this.configService.get<string>('twilio.authToken')
    if (accountSid && authToken) {
      const twilio = require('twilio')
      this.twilioClient = twilio(accountSid, authToken)
    }
  }

  async send(to: string, _subject: string | undefined, body: string, _metadata?: Record<string, unknown>): Promise<ChannelSendResult> {
    try {
      if (!this.twilioClient) {
        return { success: false, provider: 'twilio', error: 'Twilio not configured' }
      }
      const from = this.configService.get<string>('twilio.smsFrom') || '+1234567890'
      const message = await this.twilioClient.messages.create({
        body,
        from,
        to,
      })
      this.logger.log(`SMS sent to ${to}: ${message.sid}`)
      return {
        success: true,
        provider: 'twilio',
        providerMessageId: message.sid,
        providerResponse: { status: message.status, direction: message.direction },
      }
    } catch (error: any) {
      this.logger.error(`Failed to send SMS to ${to}: ${error.message}`)
      return { success: false, provider: 'twilio', error: error.message }
    }
  }
}
