import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq'
import { Injectable, Logger } from '@nestjs/common'
import { Job } from 'bullmq'
import { NotificationService } from './notification.service'
import { NotificationStatus, NotificationChannel } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name)

  constructor(
    private notificationService: NotificationService,
    private prisma: PrismaService,
  ) {
    super()
  }

  async process(job: Job<{ notificationId: string; channel?: string }>): Promise<any> {
    const { notificationId, channel } = job.data
    this.logger.debug(`Processing notification ${notificationId} (attempt ${job.attemptsMade + 1})`)

    const notification = await this.prisma.notification.findUnique({ where: { id: notificationId } })
    if (!notification) {
      this.logger.warn(`Notification ${notificationId} not found`)
      return { skipped: true, reason: 'not_found' }
    }
    if (notification.status === NotificationStatus.SENT) {
      return { skipped: true, reason: 'already_sent' }
    }
    const ch = (channel as NotificationChannel) || notification.channel
    const result = await this.notificationService.dispatch(notificationId, ch)
    return {
      notificationId,
      channel: ch,
      status: result.status,
      deliveryId: result.deliveryId,
      error: result.error,
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    this.logger.log(`Notification job ${job.id} completed`)
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error): void {
    this.logger.error(`Notification job ${job.id} failed: ${error.message}`)
  }
}
