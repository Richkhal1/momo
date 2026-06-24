import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { NotificationStatus } from '@prisma/client'
import { Queue } from 'bullmq'

@Injectable()
export class NotificationScheduleService {
  private readonly logger = new Logger(NotificationScheduleService.name)
  private readonly batchSize: number

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.batchSize = this.configService.get<number>('notifications.scheduleBatchSize', 100)
  }

  async processScheduled(): Promise<number> {
    const now = new Date()
    const scheduled = await this.prisma.notification.findMany({
      where: {
        status: NotificationStatus.SCHEDULED,
        scheduledAt: { lte: now },
      },
      take: this.batchSize,
    })
    if (scheduled.length === 0) return 0
    await this.prisma.notification.updateMany({
      where: { id: { in: scheduled.map((n) => n.id) } },
      data: { status: NotificationStatus.PENDING },
    })
    this.logger.log(`Released ${scheduled.length} scheduled notifications`)
    return scheduled.length
  }

  async enqueueScheduled(notificationQueue: Queue): Promise<number> {
    const now = new Date()
    const scheduled = await this.prisma.notification.findMany({
      where: {
        status: NotificationStatus.SCHEDULED,
        scheduledAt: { lte: now },
      },
      take: this.batchSize,
    })
    if (scheduled.length === 0) return 0
    let enqueued = 0
    for (const notification of scheduled) {
      await notificationQueue.add(
        'send',
        { notificationId: notification.id },
        { jobId: `scheduled:${notification.id}` },
      )
      enqueued++
    }
    await this.prisma.notification.updateMany({
      where: { id: { in: scheduled.map((n) => n.id) } },
      data: { status: NotificationStatus.PENDING },
    })
    this.logger.log(`Enqueued ${enqueued} scheduled notifications`)
    return enqueued
  }
}
