import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { BalanceVerificationResult } from '../interfaces/transaction-queue.interface'
import { Decimal } from '@prisma/client/runtime/library'

@Injectable()
export class TransactionBalanceService {
  private readonly logger = new Logger(TransactionBalanceService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async verify(
    walletId: string,
    amount: number,
    currency: string,
    type: string,
  ): Promise<BalanceVerificationResult> {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
      select: {
        balance: true,
        holdBalance: true,
        currency: true,
        dailyLimit: true,
        monthlyLimit: true,
        dailyVolume: true,
        monthlyVolume: true,
      },
    })

    if (!wallet) {
      throw new Error(`Wallet ${walletId} not found`)
    }

    if (wallet.currency !== currency) {
      throw new Error(`Currency mismatch: wallet=${wallet.currency}, request=${currency}`)
    }

    const balance = Number(wallet.balance)
    const holdBalance = Number(wallet.holdBalance)
    const availableBalance = balance - holdBalance
    const dailyVolume = Number(wallet.dailyVolume)
    const monthlyVolume = Number(wallet.monthlyVolume)
    const dailyLimit = Number(wallet.dailyLimit)
    const monthlyLimit = Number(wallet.monthlyLimit)

    const wouldExceedDailyLimit = type === 'WITHDRAWAL' || type === 'TRANSFER'
      ? dailyVolume + amount > dailyLimit
      : false

    const wouldExceedMonthlyLimit = type === 'WITHDRAWAL' || type === 'TRANSFER'
      ? monthlyVolume + amount > monthlyLimit
      : false

    const dailyRemaining = wouldExceedDailyLimit ? 0 : dailyLimit - dailyVolume - amount
    const monthlyRemaining = wouldExceedMonthlyLimit ? 0 : monthlyLimit - monthlyVolume - amount

    return {
      sufficient: availableBalance >= amount && !wouldExceedDailyLimit && !wouldExceedMonthlyLimit,
      availableBalance,
      requiredAmount: amount,
      holdAmount: holdBalance,
      wouldExceedDailyLimit,
      wouldExceedMonthlyLimit,
      dailyRemaining: Math.max(0, dailyRemaining),
      monthlyRemaining: Math.max(0, monthlyRemaining),
    }
  }

  async reserve(walletId: string, amount: number): Promise<void> {
    await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        holdBalance: { increment: amount },
      },
    })
  }

  async release(walletId: string, amount: number): Promise<void> {
    await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        holdBalance: { decrement: amount },
      },
    })
  }

  async deduct(walletId: string, amount: number): Promise<void> {
    await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        balance: { decrement: amount },
        holdBalance: { decrement: amount },
        dailyVolume: { increment: amount },
        monthlyVolume: { increment: amount },
        lastActivityAt: new Date(),
      },
    })
  }
}
