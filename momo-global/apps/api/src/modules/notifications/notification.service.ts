import { Injectable, Logger } from '@nestjs/common'
import { NotificationChannel, NotificationStatus } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { NotificationChannelAdapter } from './channels/channel.interface'
import { NotificationTemplateService } from './notification-template.service'
import {
  SendNotificationInput,
  SendNotificationResult,
} from './interfaces/notification.interface'

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name)
  private readonly adapters = new Map<NotificationChannel, NotificationChannelAdapter>()

  constructor(
    private prisma: PrismaService,
    private templateService: NotificationTemplateService,
  ) {}

  registerAdapter(adapter: NotificationChannelAdapter): void {
    this.adapters.set(adapter.channel, adapter)
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    let subject = input.subject
    let body = input.body

    if (input.templateId) {
      const template = await this.templateService.findById(input.templateId)
      if (template) {
        const rendered = this.templateService.render(template, input.templateVariables || {})
        body = rendered.body
        subject = rendered.subject || subject
      }
    }

    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        channel: input.channel,
        title: input.title,
        subject,
        body,
        status: input.scheduledAt ? NotificationStatus.SCHEDULED : NotificationStatus.PENDING,
        metadata: (input.metadata || undefined) as any,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
        templateId: input.templateId,
        tenantId: input.tenantId,
      },
    })
    if (input.scheduledAt) {
      this.logger.log(`Notification ${notification.id} scheduled for ${input.scheduledAt}`)
      return { notificationId: notification.id, channel: input.channel, status: NotificationStatus.SCHEDULED }
    }
    const result = await this.dispatch(notification.id, input.channel)
    return result
  }

  async dispatch(notificationId: string, channel: NotificationChannel): Promise<SendNotificationResult> {
    const notification = await this.prisma.notification.findUnique({ where: { id: notificationId } })
    if (!notification) {
      return { notificationId, channel, status: NotificationStatus.FAILED, error: 'Notification not found' }
    }
    const adapter = this.adapters.get(channel)
    if (!adapter) {
      await this.markFailed(notificationId, `No adapter for channel ${channel}`)
      return { notificationId, channel, status: NotificationStatus.FAILED, error: `No adapter for channel ${channel}` }
    }
    const user = await this.prisma.user.findUnique({ where: { id: notification.userId } })
    if (!user) {
      await this.markFailed(notificationId, 'User not found')
      return { notificationId, channel, status: NotificationStatus.FAILED, error: 'User not found' }
    }
    const recipient = this.resolveRecipient(channel, user)
    if (!recipient) {
      await this.markFailed(notificationId, `No contact info for channel ${channel}`)
      return { notificationId, channel, status: NotificationStatus.FAILED, error: `No contact info for channel ${channel}` }
    }
    const metadata = notification.metadata as Record<string, unknown> | undefined
    const result = await adapter.send(recipient, notification.subject || undefined, notification.body, metadata)
    const delivery = await this.prisma.notificationDelivery.create({
      data: {
        notificationId,
        channel,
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
        data: { status: NotificationStatus.SENT, sentAt: new Date() },
      })
      this.logger.log(`Notification ${notificationId} sent via ${channel}`)
      return { notificationId, channel, status: NotificationStatus.SENT, deliveryId: delivery.id }
    }
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: NotificationStatus.FAILED, retryCount: { increment: 1 } },
    })
    this.logger.warn(`Notification ${notificationId} failed via ${channel}: ${result.error}`)
    return { notificationId, channel, status: NotificationStatus.FAILED, error: result.error, deliveryId: delivery.id }
  }

  async markFailed(notificationId: string, error: string): Promise<void> {
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: NotificationStatus.FAILED },
    })
    await this.prisma.notificationDelivery.create({
      data: {
        notificationId,
        channel: NotificationChannel.IN_APP,
        status: NotificationStatus.FAILED,
        errorMessage: error,
        attemptCount: 1,
      },
    })
  }

  private resolveRecipient(channel: NotificationChannel, user: any): string | null {
    switch (channel) {
      case NotificationChannel.EMAIL:
        return user.email || null
      case NotificationChannel.SMS:
      case NotificationChannel.WHATSAPP:
        return user.phone || null
      case NotificationChannel.PUSH:
        return null
      default:
        return null
    }
  }
}
