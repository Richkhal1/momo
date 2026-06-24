import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionWebhookService } from './transaction-webhook.service'

@Injectable()
export class TransactionCronService implements OnModuleInit {
  private readonly logger = new Logger(TransactionCronService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly webhookService: TransactionWebhookService,
  ) {}

  onModuleInit() {
    setInterval(() => this.retryFailedWebhooks(), 60 * 1000)
    setInterval(() => this.expireStaleTransactions(), 5 * 60 * 1000)
    setInterval(() => this.cleanupDeadQueue(), 30 * 60 * 1000)
    this.logger.log('Transaction cron jobs scheduled')
  }

  async retryFailedWebhooks(): Promise<void> {
    const count = await this.webhookService.retryFailed()
    if (count > 0) {
      this.logger.log(`Retried ${count} failed webhook deliveries`)
    }
  }

  async expireStaleTransactions(): Promise<void> {
    const cutoff = new Date(Date.now() - 3600000)

    const result = await this.prisma.transaction.updateMany({
      where: {
        status: 'PENDING',
        queueStatus: 'QUEUED',
        queuedAt: { lt: cutoff },
      },
      data: {
        status: 'EXPIRED',
        queueStatus: 'FAILED',
        queueLastError: 'Transaction expired in queue',
        completedAt: new Date(),
      },
    })

    if (result.count > 0) {
      this.logger.warn(`Expired ${result.count} stale transactions`)
    }
  }

  async cleanupDeadQueue(): Promise<void> {
    const cutoff = new Date(Date.now() - 7 * 86400000)

    const result = await this.prisma.transaction.updateMany({
      where: {
        queueStatus: 'DEAD',
        completedAt: { lt: cutoff },
      },
      data: {
        queueLastError: 'Purged from dead queue',
      },
    })

    if (result.count > 0) {
      this.logger.log(`Cleaned up ${result.count} dead queue entries`)
    }
  }
}
