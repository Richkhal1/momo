import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class TransactionRetryService {
  private readonly logger = new Logger(TransactionRetryService.name)
  private readonly maxAttempts: number

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.maxAttempts = this.config.get<number>('transaction.maxRetryAttempts', 5)
  }

  getMaxAttempts(): number {
    return this.maxAttempts
  }

  calculateDelay(attempt: number): number {
    const delays = [0, 30, 120, 300, 600, 1800]
    if (attempt < delays.length) return delays[attempt] * 1000
    return 3600 * 1000
  }

  shouldRetry(attempt: number, error?: string): boolean {
    if (attempt >= this.maxAttempts) return false
    if (!error) return true

    const nonRetryable = [
      'Insufficient balance',
      'Invalid amount',
      'User not found',
      'Wallet not found',
      'Duplicate reference',
      'Currency mismatch',
      'Transaction rejected by fraud check',
    ]

    return !nonRetryable.some((msg) => error.includes(msg))
  }

  async moveToDeadQueue(transactionId: string, error: string): Promise<void> {
    await this.prisma.transaction.update({
      where: { id: transactionId },
      data: {
        status: 'FAILED',
        queueStatus: 'DEAD',
        queueLastError: error,
      },
    })

    this.logger.warn(`Transaction ${transactionId} moved to dead queue: ${error}`)
  }
}
