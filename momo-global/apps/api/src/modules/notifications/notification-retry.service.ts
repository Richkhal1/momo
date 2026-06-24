import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { NotificationChannel, NotificationStatus } from '@prisma/client'
import { DEFAULT_RETRY_CONFIG, CHANNEL_FALLBACK_ORDER, RetryConfig } from './interfaces/notification.interface'
import { NotificationChannelAdapter } from './channels/channel.interface'

@Injectable()
export class NotificationRetryService {
  private readonly logger = new Logger(NotificationRetryService.name)
  private readonly config: RetryConfig

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.config = {
      maxAttempts: this.configService.get<number>('notifications.retryMaxAttempts', DEFAULT_RETRY_CONFIG.maxAttempts),
      baseDelayMs: this.configService.get<number>('notifications.retryBaseDelayMs', DEFAULT_RETRY_CONFIG.baseDelayMs),
      maxDelayMs: this.configService.get<number>('notifications.retryMaxDelayMs', DEFAULT_RETRY_CONFIG.maxDelayMs),
      backoffFactor: this.configService.get<number>('notifications.retryBackoffFactor', DEFAULT_RETRY_CONFIG.backoffFactor),
    }
  }

  getNextRetryDelay(attempt: number): number {
    const delay = this.config.baseDelayMs * Math.pow(this.config.backoffFactor, attempt)
    return Math.min(delay, this.config.maxDelayMs)
  }

  shouldRetry(attempt: number): boolean {
    return attempt < this.config.maxAttempts
  }

  getFallbackChannels(channel: NotificationChannel): NotificationChannel[] {
    return CHANNEL_FALLBACK_ORDER[channel] || []
  }

  async processRetries(adapterMap: Map<NotificationChannel, NotificationChannelAdapter>): Promise<number> {
    const now = new Date()
    const due = await this.prisma.notificationDelivery.findMany({
      where: {
        status: NotificationStatus.FAILED,
        nextRetryAt: { lte: now },
        attemptCount: { lt: this.config.maxAttempts },
      },
      include: { notification: true },
      take: 50,
    })
    let retried = 0
    for (const delivery of due) {
      const adapter = adapterMap.get(delivery.channel)
      if (!adapter) continue
      const result = await adapter.send(
        delivery.notification.userId,
        delivery.notification.subject || undefined,
        delivery.notification.body,
        delivery.notification.metadata as Record<string, unknown> | undefined,
      )
      const nextAttempt = delivery.attemptCount + 1
      if (result.success) {
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: NotificationStatus.SENT,
            providerResponse: (result.providerResponse || undefined) as any,
            providerMessageId: result.providerMessageId,
            completedAt: new Date(),
            attemptCount: nextAttempt,
          },
        })
        await this.prisma.notification.update({
          where: { id: delivery.notificationId },
          data: { status: NotificationStatus.SENT, sentAt: new Date() },
        })
        retried++
      } else {
        const shouldContinue = this.shouldRetry(nextAttempt)
        const updates: any = {
          status: shouldContinue ? NotificationStatus.PENDING : NotificationStatus.FAILED,
          errorMessage: result.error,
          attemptCount: nextAttempt,
        }
        if (shouldContinue) {
          updates.nextRetryAt = new Date(Date.now() + this.getNextRetryDelay(nextAttempt))
        }
        await this.prisma.notificationDelivery.update({ where: { id: delivery.id }, data: updates })
        if (!shouldContinue) {
          await this.tryFallbackChannel(delivery.notificationId, delivery.channel, adapterMap)
        }
        retried++
      }
    }
    if (due.length > 0) {
      this.logger.log(`Processed ${retried} retry deliveries`)
    }
    return retried
  }

  private async tryFallbackChannel(
    notificationId: string,
    failedChannel: NotificationChannel,
    adapterMap: Map<NotificationChannel, NotificationChannelAdapter>,
  ): Promise<void> {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    })
    if (!notification) return
    const fallbacks = this.getFallbackChannels(failedChannel)
    for (const fbChannel of fallbacks) {
      const adapter = adapterMap.get(fbChannel)
      if (!adapter) continue
      const result = await adapter.send(
        notification.userId,
        notification.subject || undefined,
        notification.body,
        notification.metadata as Record<string, unknown> | undefined,
      )
      await this.prisma.notificationDelivery.create({
        data: {
          notificationId,
          channel: fbChannel,
          status: result.success ? NotificationStatus.SENT : NotificationStatus.FAILED,
          provider: result.provider,
          providerMessageId: result.providerMessageId,
          providerResponse: (result.providerResponse || undefined) as any,
          errorMessage: result.error,
          attemptCount: 1,
          completedAt: result.success ? new Date() : undefined,
        },
      })
      if (result.success) {
        await this.prisma.notification.update({
          where: { id: notificationId },
          data: { channel: fbChannel, status: NotificationStatus.SENT, sentAt: new Date() },
        })
        this.logger.log(`Fallback to ${fbChannel} succeeded for notification ${notificationId}`)
        break
      }
    }
  }
}
