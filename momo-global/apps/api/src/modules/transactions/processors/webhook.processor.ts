import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Job } from 'bullmq'
import { Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionWebhookService } from '../services/transaction-webhook.service'

@Processor('transaction-webhook')
export class WebhookProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhookProcessor.name)

  constructor(
    private readonly webhookService: TransactionWebhookService,
    private readonly prisma: PrismaService,
  ) {
    super()
  }

  async process(job: Job): Promise<any> {
    const { transactionId, userId, type, status, amount, currency, feeAmount, description, providerRef, metadata } = job.data

    try {
      await this.webhookService.dispatch(
        transactionId,
        userId,
        type,
        status,
        amount,
        currency,
        feeAmount || 0,
        description,
        providerRef,
        metadata,
      )

      return { success: true }
    } catch (error: any) {
      this.logger.error(`Webhook dispatch error: ${error.message}`, error.stack)
      throw error
    }
  }
}
