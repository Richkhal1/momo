import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import { NotificationChannelAdapter } from '../channel.interface'
import { ChannelSendResult } from '../../interfaces/notification.interface'
import { NotificationChannel } from '@prisma/client'

@Injectable()
export class EmailChannelService implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.EMAIL
  private readonly logger = new Logger(EmailChannelService.name)
  private transporter: nodemailer.Transporter

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('email.host'),
      port: this.configService.get<number>('email.port'),
      secure: this.configService.get<boolean>('email.secure'),
      auth: {
        user: this.configService.get<string>('email.user'),
        pass: this.configService.get<string>('email.pass'),
      },
    })
  }

  async send(to: string, subject: string | undefined, body: string, metadata?: Record<string, unknown>): Promise<ChannelSendResult> {
    try {
      const from = `"${this.configService.get<string>('email.fromName')}" <${this.configService.get<string>('email.fromAddress')}>`
      const info = await this.transporter.sendMail({
        from,
        to,
        subject: subject || 'No Subject',
        text: body,
        html: metadata?.html as string | undefined,
      })
      this.logger.log(`Email sent to ${to}: ${info.messageId}`)
      return {
        success: true,
        provider: 'smtp',
        providerMessageId: info.messageId,
        providerResponse: { accepted: info.accepted, rejected: info.rejected },
      }
    } catch (error: any) {
      this.logger.error(`Failed to send email to ${to}: ${error.message}`)
      return { success: false, provider: 'smtp', error: error.message }
    }
  }
}
