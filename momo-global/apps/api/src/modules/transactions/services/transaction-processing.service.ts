import { Injectable, Logger } from '@nestjs/common'
import { InjectQueue } from '@nestjs/bullmq'
import { Queue } from 'bullmq'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { EnqueueTransactionDto, TransactionJobData } from '../interfaces/transaction-queue.interface'
import { TransactionValidationService } from './transaction-validation.service'
import { TransactionFraudService } from './transaction-fraud.service'
import { TransactionBalanceService } from './transaction-balance.service'
import { TransactionWebhookService } from './transaction-webhook.service'
import { TransactionRetryService } from './transaction-retry.service'

@Injectable()
export class TransactionProcessingService {
  private readonly logger = new Logger(TransactionProcessingService.name)

  constructor(
    @InjectQueue('transaction-validation') private readonly validationQueue: Queue,
    @InjectQueue('transaction-fraud') private readonly fraudQueue: Queue,
    @InjectQueue('transaction-execution') private readonly executionQueue: Queue,
    @InjectQueue('transaction-webhook') private readonly webhookQueue: Queue,
    private readonly validationService: TransactionValidationService,
    private readonly fraudService: TransactionFraudService,
    private readonly balanceService: TransactionBalanceService,
    private readonly webhookService: TransactionWebhookService,
    private readonly retryService: TransactionRetryService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async enqueue(dto: EnqueueTransactionDto): Promise<{ transactionId: string; queueStatus: string }> {
    // 1. Idempotency check
    if (dto.idempotencyKey) {
      const existing = await this.prisma.idempotencyKey.findUnique({
        where: { key: dto.idempotencyKey },
      })
      if (existing) {
        return {
          transactionId: existing.transactionId || '',
          queueStatus: 'DUPLICATE',
        }
      }
    }

    // 2. Create transaction record
    const transaction = await this.prisma.transaction.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        status: 'PENDING',
        amount: dto.amount,
        currency: dto.currency,
        reference: dto.reference,
        description: dto.description,
        callbackUrl: dto.callbackUrl,
        metadata: dto.metadata as any,
        idempotencyKey: dto.idempotencyKey,
        queueStatus: 'QUEUED',
        queuedAt: new Date(),
      },
    })

    // 3. Store idempotency key
    if (dto.idempotencyKey) {
      await this.prisma.idempotencyKey.create({
        data: {
          key: dto.idempotencyKey,
          transactionId: transaction.id,
          expiresAt: new Date(Date.now() + 86400000),
        },
      })
    }

    // 4. Build job data
    const jobData: TransactionJobData = {
      transactionId: transaction.id,
      userId: dto.userId,
      reference: dto.reference,
      type: dto.type,
      amount: dto.amount,
      currency: dto.currency,
      description: dto.description,
      callbackUrl: dto.callbackUrl,
      metadata: dto.metadata,
      idempotencyKey: dto.idempotencyKey,
      sourceIp: dto.sourceIp,
      userAgent: dto.userAgent,
      deviceId: dto.deviceId,
      location: dto.location,
      walletId: dto.walletId,
      counterpartyWalletId: dto.counterpartyWalletId,
      providerRef: dto.providerRef,
      attempt: 0,
      maxAttempts: this.retryService.getMaxAttempts(),
    }

    // 5. Enqueue validation
    await this.validationQueue.add('validate', jobData, {
      attempts: 1,
      removeOnComplete: 100,
      removeOnFail: 100,
    })

    return {
      transactionId: transaction.id,
      queueStatus: 'QUEUED',
    }
  }

  async getQueueStatus(transactionId: string): Promise<any> {
    const tx = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
      select: {
        id: true,
        status: true,
        queueStatus: true,
        queueAttempts: true,
        queueLastError: true,
        queuedAt: true,
        processingAt: true,
        completedAt: true,
        fraudScore: true,
        fraudAction: true,
      },
    })
    if (!tx) return null

    return tx
  }
}
