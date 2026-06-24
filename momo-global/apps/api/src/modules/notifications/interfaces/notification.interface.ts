import { NotificationChannel, NotificationStatus } from '@prisma/client'

export interface SendNotificationInput {
  userId: string
  channel: NotificationChannel
  title: string
  body: string
  subject?: string
  templateId?: string
  templateVariables?: Record<string, unknown>
  metadata?: Record<string, unknown>
  scheduledAt?: Date | string
  tenantId?: string
}

export interface SendNotificationResult {
  notificationId: string
  channel: NotificationChannel
  status: NotificationStatus
  deliveryId?: string
  error?: string
}

export interface NotificationTemplateInput {
  name: string
  channel: NotificationChannel
  subject?: string
  body: string
  variables: string[]
  metadata?: Record<string, unknown>
  tenantId?: string
}

export interface ChannelSendResult {
  success: boolean
  provider?: string
  providerMessageId?: string
  providerResponse?: Record<string, unknown>
  error?: string
}

export interface RetryConfig {
  maxAttempts: number
  baseDelayMs: number
  maxDelayMs: number
  backoffFactor: number
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelayMs: 60_000,
  maxDelayMs: 3_600_000,
  backoffFactor: 2,
}

export const CHANNEL_FALLBACK_ORDER: Record<NotificationChannel, NotificationChannel[]> = {
  WHATSAPP: [NotificationChannel.SMS, NotificationChannel.EMAIL],
  SMS: [NotificationChannel.WHATSAPP, NotificationChannel.EMAIL],
  EMAIL: [NotificationChannel.SMS],
  PUSH: [NotificationChannel.SMS],
  IN_APP: [],
}
