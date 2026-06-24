import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Job } from 'bullmq'
import { Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionBalanceService } from '../services/transaction-balance.service'
import { TransactionRetryService } from '../services/transaction-retry.service'
import { TransactionJobData } from '../interfaces/transaction-queue.interface'
import { InjectQueue } from '@nestjs/bullmq'
import { Queue } from 'bullmq'

@Processor('transaction-execution')
export class ExecutionProcessor extends WorkerHost {
  private readonly logger = new Logger(ExecutionProcessor.name)

  constructor(
    private readonly balanceService: TransactionBalanceService,
    private readonly retryService: TransactionRetryService,
    private readonly prisma: PrismaService,
    @InjectQueue('transaction-webhook') private readonly webhookQueue: Queue,
    @InjectQueue('transaction-execution') private readonly executionQueue: Queue,
  ) {
    super()
  }

  async process(job: Job<TransactionJobData>): Promise<any> {
    const { transactionId, walletId, counterpartyWalletId, amount, currency, type, reference, callbackUrl } = job.data

    try {
      // Balance verification for debit transactions
      if (walletId && ['WITHDRAWAL', 'TRANSFER', 'CARD_TOPUP', 'FEE'].includes(type)) {
        const balanceCheck = await this.balanceService.verify(walletId, amount, currency, type)
        if (!balanceCheck.sufficient) {
          const reasons: string[] = []
          if (!balanceCheck.sufficient && balanceCheck.availableBalance < amount)
            reasons.push(`Insufficient balance: have ${balanceCheck.availableBalance}, need ${amount}`)
          if (balanceCheck.wouldExceedDailyLimit)
            reasons.push('Would exceed daily limit')
          if (balanceCheck.wouldExceedMonthlyLimit)
            reasons.push('Would exceed monthly limit')

          const error = reasons.join('; ')

          if (this.retryService.shouldRetry(job.data.attempt, error)) {
            const delay = this.retryService.calculateDelay(job.data.attempt + 1)
            await this.executionQueue.add('execute', { ...job.data, attempt: job.data.attempt + 1 }, {
              delay,
              attempts: 1,
              removeOnComplete: 100,
              removeOnFail: 100,
            })
            await this.prisma.transaction.update({
              where: { id: transactionId },
              data: {
                queueStatus: 'QUEUED',
                queueLastError: error,
                queueAttempts: { increment: 1 },
              },
            })
            return { success: false, retry: true, delay, error }
          }

          await this.retryService.moveToDeadQueue(transactionId, error)
          await this.dispatchWebhook(job.data, 'FAILED')
          return { success: false, error }
        }
      }

      // Execute the transaction — update status
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: 'SUCCESS',
          queueStatus: 'COMPLETED',
          completedAt: new Date(),
          queueAttempts: { increment: 1 },
        },
      })

      // Dispatch webhook
      await this.dispatchWebhook(job.data, 'SUCCESS')

      return { success: true, transactionId }
    } catch (error: any) {
      this.logger.error(`Execution error for ${transactionId}: ${error.message}`, error.stack)

      if (this.retryService.shouldRetry(job.data.attempt, error.message)) {
        const delay = this.retryService.calculateDelay(job.data.attempt + 1)
        await this.executionQueue.add('execute', { ...job.data, attempt: job.data.attempt + 1 }, {
          delay,
          attempts: 1,
          removeOnComplete: 100,
          removeOnFail: 100,
        })
        await this.prisma.transaction.update({
          where: { id: transactionId },
          data: {
            queueStatus: 'QUEUED',
            queueLastError: error.message,
            queueAttempts: { increment: 1 },
          },
        })
        return { success: false, retry: true, delay }
      }

      await this.retryService.moveToDeadQueue(transactionId, error.message)
      await this.dispatchWebhook(job.data, 'FAILED')
      return { success: false, error: error.message }
    }
  }

  private async dispatchWebhook(data: TransactionJobData, status: string): Promise<void> {
    if (!data.callbackUrl) return

    await this.webhookQueue.add('dispatch', {
      ...data,
      status,
    }, {
      attempts: 1,
      removeOnComplete: 100,
      removeOnFail: 100,
    })
  }
}
