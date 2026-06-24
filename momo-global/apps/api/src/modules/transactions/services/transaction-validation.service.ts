import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class TransactionValidationService {
  private readonly logger = new Logger(TransactionValidationService.name)
  private readonly minAmount: number
  private readonly maxAmount: number

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.minAmount = this.config.get<number>('transaction.minAmount', 0.01)
    this.maxAmount = this.config.get<number>('transaction.maxAmount', 999999.99)
  }

  async validate(
    userId: string,
    type: string,
    amount: number,
    currency: string,
    reference: string,
  ): Promise<{ valid: boolean; errors: string[]; warnings: string[] }> {
    const errors: string[] = []
    const warnings: string[] = []

    if (!amount || amount <= 0) errors.push('Amount must be positive')
    if (amount < this.minAmount) errors.push(`Amount below minimum of ${this.minAmount}`)
    if (amount > this.maxAmount) errors.push(`Amount exceeds maximum of ${this.maxAmount}`)

    if (!currency || currency.length < 2) errors.push('Invalid currency')
    if (!reference || reference.length < 3) errors.push('Invalid reference')

    if (!Object.values(types).includes(type as any)) {
      const validTypes = Object.values(types).join(', ')
      errors.push(`Invalid transaction type: ${type}. Valid: ${validTypes}`)
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, kycTier: true, lockedUntil: true },
    })
    if (!user) errors.push('User not found')
    else if (!user.isActive) errors.push('User account is inactive')
    else if (user.lockedUntil && user.lockedUntil > new Date())
      errors.push('User account is temporarily locked')

    if (user?.kycTier === 'UNVERIFIED' && amount > 100)
      warnings.push('KYC not completed — large transaction may be flagged')

    const existing = await this.prisma.transaction.findUnique({
      where: { reference },
      select: { id: true, status: true },
    })
    if (existing) {
      if (existing.status === 'PENDING') warnings.push('Transaction already pending')
      else errors.push('Duplicate reference — transaction already exists')
    }

    return { valid: errors.length === 0, errors, warnings }
  }

  async validateWallet(walletId: string): Promise<{ valid: boolean; error?: string }> {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
      select: { isActive: true },
    })
    if (!wallet) return { valid: false, error: 'Wallet not found' }
    if (!wallet.isActive) return { valid: false, error: 'Wallet is inactive' }
    return { valid: true }
  }
}

const types = {
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
  TRANSFER: 'TRANSFER',
  CARD_TOPUP: 'CARD_TOPUP',
  CARD_PURCHASE: 'CARD_PURCHASE',
  CARD_REFUND: 'CARD_REFUND',
  SUBSCRIPTION_PAYMENT: 'SUBSCRIPTION_PAYMENT',
  REFERRAL_REWARD: 'REFERRAL_REWARD',
  REFUND: 'REFUND',
  REVERSAL: 'REVERSAL',
  FEE: 'FEE',
}
