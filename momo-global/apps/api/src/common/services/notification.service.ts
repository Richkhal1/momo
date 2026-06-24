import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import Twilio from 'twilio'

export interface EmailOptions {
  to: string
  subject: string
  html: string
}

export interface SmsOptions {
  to: string
  body: string
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name)
  private emailTransporter: nodemailer.Transporter
  private twilioClient: ReturnType<typeof Twilio> | null = null

  constructor(private configService: ConfigService) {
    if (this.configService.get<string>('SMTP_HOST')) {
      this.emailTransporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST'),
        port: this.configService.get<number>('SMTP_PORT', 587),
        secure: this.configService.get<boolean>('SMTP_SECURE', false),
        auth: {
          user: this.configService.get<string>('SMTP_USER'),
          pass: this.configService.get<string>('SMTP_PASS'),
        },
      })
    }

    const twilioAccountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID')
    const twilioAuthToken = this.configService.get<string>('TWILIO_AUTH_TOKEN')
    if (twilioAccountSid && twilioAuthToken) {
      this.twilioClient = Twilio(twilioAccountSid, twilioAuthToken)
    }
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    this.logger.log(`Email to ${options.to}: ${options.subject}`)
    if (!this.emailTransporter) {
      this.logger.warn('SMTP not configured — email skipped')
      return
    }
    await this.emailTransporter.sendMail({
      from: this.configService.get<string>('SMTP_FROM', 'noreply@momoglobal.com'),
      to: options.to,
      subject: options.subject,
      html: options.html,
    })
  }

  async sendSms(options: SmsOptions): Promise<void> {
    this.logger.log(`SMS to ${options.to}: ${options.body.substring(0, 50)}...`)
    if (!this.twilioClient) {
      this.logger.warn('Twilio not configured — SMS skipped')
      return
    }
    await this.twilioClient.messages.create({
      from: this.configService.get<string>('TWILIO_PHONE'),
      to: options.to,
      body: options.body,
    })
  }

  async sendOtpEmail(email: string, code: string, purpose: string): Promise<void> {
    await this.sendEmail({
      to: email,
      subject: `Your ${purpose.replace(/_/g, ' ').toLowerCase()} code`,
      html: `
        <div style="font-family: 'Inter', Arial, sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #f59e0b;">MoMoGlobal</h2>
          <p>Your verification code is:</p>
          <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; background: #f5f5f5; border-radius: 8px; margin: 16px 0;">
            ${code}
          </div>
          <p style="color: #666;">This code expires in 5 minutes. If you didn't request this, ignore this email.</p>
        </div>
      `,
    })
  }

  async sendOtpSms(phone: string, code: string): Promise<void> {
    await this.sendSms({
      to: phone,
      body: `Your MoMoGlobal verification code is: ${code}. It expires in 5 minutes.`,
    })
  }
}
