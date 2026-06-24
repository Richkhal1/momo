import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Job } from 'bullmq'
import { Logger, Inject } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionFraudService } from '../services/transaction-fraud.service'
import { TransactionBalanceService } from '../services/transaction-balance.service'
import { TransactionJobData } from '../interfaces/transaction-queue.interface'
import { InjectQueue } from '@nestjs/bullmq'
import { Queue } from 'bullmq'

@Processor('transaction-fraud')
export class FraudProcessor extends WorkerHost {
  private readonly logger = new Logger(FraudProcessor.name)

  constructor(
    private readonly fraudService: TransactionFraudService,
    private readonly balanceService: TransactionBalanceService,
    private readonly prisma: PrismaService,
    @InjectQueue('transaction-execution') private readonly executionQueue: Queue,
    @InjectQueue('transaction-webhook') private readonly webhookQueue: Queue,
  ) {
    super()
  }

  async process(job: Job<TransactionJobData>): Promise<any> {
    const { transactionId, userId, type, amount, currency, sourceIp, deviceId, userAgent, walletId } = job.data

    try {
      let balance = 0
      if (walletId) {
        try {
          const balCheck = await this.balanceService.verify(walletId, amount, currency, type)
          balance = balCheck.availableBalance
        } catch {}
      }

      const fraudResult = await this.fraudService.evaluate(
        userId,
        transactionId,
        type,
        amount,
        currency,
        { sourceIp, deviceId, userAgent },
        balance,
      )

      if (fraudResult.action === 'BLOCK') {
        await this.prisma.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'FAILED',
            queueStatus: 'FAILED',
            fraudScore: fraudResult.score,
            fraudAction: 'BLOCK',
            queueLastError: `Fraud check blocked: ${fraudResult.overallReason}`,
            completedAt: new Date(),
          },
        })
        return { success: false, action: 'BLOCKED', reason: fraudResult.overallReason }
      }

      if (fraudResult.action === 'FLAG' || fraudResult.action === 'REQUIRE_OTP') {
        await this.prisma.transaction.update({
          where: { id: transactionId },
          data: {
            fraudScore: fraudResult.score,
            fraudAction: fraudResult.action,
            queueStatus: fraudResult.action === 'REQUIRE_OTP' ? 'QUEUED' : 'PROCESSING',
          },
        })
      }

      await this.executionQueue.add('execute', job.data, {
        attempts: 1,
        removeOnComplete: 100,
        removeOnFail: 100,
      })

      return { success: true, fraudScore: fraudResult.score, action: fraudResult.action }
    } catch (error: any) {
      this.logger.error(`Fraud processor error: ${error.message}`, error.stack)
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          queueStatus: 'FAILED',
          queueLastError: `Fraud check error: ${error.message}`,
          queueAttempts: { increment: 1 },
        },
      })
      throw error
    }
  }
}
