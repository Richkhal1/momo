import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Job } from 'bullmq'
import { Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionValidationService } from '../services/transaction-validation.service'
import { TransactionFraudService } from '../services/transaction-fraud.service'
import { TransactionBalanceService } from '../services/transaction-balance.service'
import { TransactionJobData } from '../interfaces/transaction-queue.interface'
import { TransactionRetryService } from '../services/transaction-retry.service'
import { Queue } from 'bullmq'
import { InjectQueue } from '@nestjs/bullmq'

@Processor('transaction-validation')
export class ValidationProcessor extends WorkerHost {
  private readonly logger = new Logger(ValidationProcessor.name)

  constructor(
    private readonly validationService: TransactionValidationService,
    private readonly fraudService: TransactionFraudService,
    private readonly balanceService: TransactionBalanceService,
    private readonly retryService: TransactionRetryService,
    private readonly prisma: PrismaService,
    @InjectQueue('transaction-fraud') private readonly fraudQueue: Queue,
  ) {
    super()
  }

  async process(job: Job<TransactionJobData>): Promise<any> {
    const { transactionId, userId, type, amount, currency, reference } = job.data

    try {
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: { queueStatus: 'PROCESSING', processingAt: new Date() },
      })

      const validation = await this.validationService.validate(userId, type, amount, currency, reference)
      if (!validation.valid) {
        await this.handleFailure(transactionId, validation.errors.join('; '), job)
        return { success: false, errors: validation.errors }
      }

      await this.fraudQueue.add('fraud-check', job.data, {
        attempts: 1,
        removeOnComplete: 100,
        removeOnFail: 100,
      })

      return { success: true, transactionId }
    } catch (error: any) {
      this.logger.error(`Validation processor error: ${error.message}`, error.stack)
      await this.handleFailure(transactionId, error.message, job)
      throw error
    }
  }

  private async handleFailure(transactionId: string, error: string, job: Job): Promise<void> {
    await this.prisma.transaction.update({
      where: { id: transactionId },
      data: {
        queueStatus: 'FAILED',
        queueLastError: error,
        queueAttempts: { increment: 1 },
      },
    })
  }
}
