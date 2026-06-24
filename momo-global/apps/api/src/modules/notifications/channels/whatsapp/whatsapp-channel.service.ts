import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NotificationChannelAdapter } from '../channel.interface'
import { ChannelSendResult } from '../../interfaces/notification.interface'
import { NotificationChannel } from '@prisma/client'

@Injectable()
export class WhatsappChannelService implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.WHATSAPP
  private readonly logger = new Logger(WhatsappChannelService.name)
  private twilioClient: any

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get<string>('twilio.accountSid')
    const authToken = this.configService.get<string>('twilio.authToken')
    if (accountSid && authToken) {
      const twilio = require('twilio')
      this.twilioClient = twilio(accountSid, authToken)
    }
  }

  async send(to: string, _subject: string | undefined, body: string, metadata?: Record<string, unknown>): Promise<ChannelSendResult> {
    try {
      if (!this.twilioClient) {
        return { success: false, provider: 'twilio', error: 'Twilio not configured' }
      }
      const from = this.configService.get<string>('twilio.whatsappFrom') || 'whatsapp:+14155238886'
      const recipient = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`
      const message = await this.twilioClient.messages.create({
        body,
        from,
        to: recipient,
        mediaUrl: metadata?.mediaUrl as string[] | undefined,
      })
      this.logger.log(`WhatsApp sent to ${to}: ${message.sid}`)
      return {
        success: true,
        provider: 'twilio-whatsapp',
        providerMessageId: message.sid,
        providerResponse: { status: message.status },
      }
    } catch (error: any) {
      this.logger.error(`Failed to send WhatsApp to ${to}: ${error.message}`)
      return { success: false, provider: 'twilio-whatsapp', error: error.message }
    }
  }
}
