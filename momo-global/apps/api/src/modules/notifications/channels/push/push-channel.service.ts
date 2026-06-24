import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NotificationChannelAdapter } from '../channel.interface'
import { ChannelSendResult } from '../../interfaces/notification.interface'
import { NotificationChannel } from '@prisma/client'

@Injectable()
export class PushChannelService implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.PUSH
  private readonly logger = new Logger(PushChannelService.name)
  private fcmApp: any

  constructor(private configService: ConfigService) {
    const serviceAccountPath = this.configService.get<string>('fcm.serviceAccountPath')
    if (serviceAccountPath) {
      try {
        const admin = require('firebase-admin')
        if (!admin.apps.length) {
          const serviceAccount = require(serviceAccountPath)
          this.fcmApp = admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
        } else {
          this.fcmApp = admin.app()
        }
      } catch (e: any) {
        this.logger.warn(`Firebase not configured: ${e.message}`)
      }
    }
  }

  async send(to: string, _subject: string | undefined, body: string, metadata?: Record<string, unknown>): Promise<ChannelSendResult> {
    try {
      if (!this.fcmApp) {
        return { success: false, provider: 'fcm', error: 'Firebase not configured' }
      }
      const message: any = {
        notification: { title: metadata?.title as string || body.substring(0, 50), body },
        token: to,
        data: metadata?.data as Record<string, string> | undefined,
        android: metadata?.android as Record<string, unknown> | undefined,
        apns: metadata?.apns as Record<string, unknown> | undefined,
      }
      const response = await this.fcmApp.messaging().send(message)
      this.logger.log(`Push sent to device ${to.substring(0, 20)}...: ${response}`)
      return { success: true, provider: 'fcm', providerMessageId: response }
    } catch (error: any) {
      this.logger.error(`Failed to send push: ${error.message}`)
      return { success: false, provider: 'fcm', error: error.message }
    }
  }
}
