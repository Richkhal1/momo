import { ChannelSendResult } from '../interfaces/notification.interface'
import { NotificationChannel } from '@prisma/client'

export interface NotificationChannelAdapter {
  readonly channel: NotificationChannel
  send(to: string, subject: string | undefined, body: string, metadata?: Record<string, unknown>): Promise<ChannelSendResult>
}
