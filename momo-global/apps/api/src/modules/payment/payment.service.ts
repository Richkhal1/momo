import { Injectable, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import {
  CreatePaymentRequest,
  PaymentResponse,
  PaymentStatus,
  RefundResponse,
  WebhookResult,
} from './interfaces'
import { ProviderRegistry } from './providers/provider-registry'

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: ProviderRegistry,
  ) {}

  async initiatePayment(dto: {
    provider: string
    amount: number
    phone: string
    network?: string
    description?: string
    callbackUrl?: string
    idempotencyKey?: string
    metadata?: Record<string, unknown>
  }): Promise<{
    success: boolean
    reference: string
    providerRef: string
    status: string
    message?: string
  }> {
    const provider = this.providerRegistry.getProvider(dto.provider)
    const reference = dto.idempotencyKey || this.generateReference(dto.provider)

    const existingTx = await this.prisma.transaction.findUnique({
      where: { reference },
    })
    if (existingTx) {
      return {
        success: existingTx.status === 'SUCCESS',
        reference: existingTx.reference,
        providerRef: existingTx.providerRef || '',
        status: existingTx.status,
        message: 'Transaction already exists with this reference',
      }
    }

    const user = await this.findUserByPhone(dto.phone)
    if (!user) {
      return {
        success: false,
        reference,
        providerRef: '',
        status: 'FAILED',
        message: 'No account found for this phone number',
      }
    }

    const wallet = await this.prisma.wallet.findUnique({ where: { userId: user.id } })
    if (!wallet) {
      return {
        success: false,
        reference,
        providerRef: '',
        status: 'FAILED',
        message: 'User has no wallet',
      }
    }

    const paymentRequest: CreatePaymentRequest = {
      amount: dto.amount,
      currency: 'GHS',
      phone: dto.phone,
      network: dto.network,
      reference,
      description: dto.description || 'MoMoGlobal payment',
      callbackUrl: dto.callbackUrl,
      metadata: dto.metadata,
    }

    const providerResponse = await provider.createPayment(paymentRequest)

    if (!providerResponse.success) {
      return {
        success: false,
        reference,
        providerRef: providerResponse.providerRef,
        status: 'FAILED',
        message: providerResponse.message || 'Provider rejected the payment',
      }
    }

    await this.prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'DEPOSIT',
        status: 'PENDING',
        amount: new Prisma.Decimal(dto.amount),
        currency: 'GHS',
        reference,
        providerRef: providerResponse.providerRef,
        description: dto.description || `Deposit via ${dto.provider}`,
        callbackUrl: dto.callbackUrl || null,
        metadata: {
          provider: dto.provider,
          phone: dto.phone,
          network: dto.network,
          ...dto.metadata,
          providerTransactionId: providerResponse.transactionId,
        },
        paymentRequest: {
          create: {
            provider: dto.provider,
            providerRef: providerResponse.providerRef,
            amount: new Prisma.Decimal(dto.amount),
            currency: 'GHS',
            status: 'PENDING',
            momoMsisdn: dto.phone,
            network: dto.network || '',
            callbackUrl: dto.callbackUrl || null,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000),
          },
        },
      },
    })

    this.logger.log(`Payment initiated: ${reference} — GHS ${dto.amount} via ${dto.provider}`)

    return {
      success: true,
      reference,
      providerRef: providerResponse.providerRef,
      status: 'PENDING',
      message: providerResponse.message,
    }
  }

  async initiateMomoDeposit(
    userId: string,
    amountGhs: number,
    phone: string,
    network: 'MTN' | 'TELECEL' | 'AIRTELTIGO',
  ): Promise<{ reference: string; message: string }> {
    const reference = `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`

    await this.prisma.transaction.create({
      data: {
        userId,
        type: 'DEPOSIT',
        status: 'PENDING',
        amount: new Prisma.Decimal(amountGhs),
        currency: 'GHS',
        reference,
        description: `MoMo deposit via ${network}`,
      },
    })

    this.logger.log(`MoMo deposit initiated: ${reference} for GHS ${amountGhs} from ${phone} on ${network}`)

    return { reference, message: `Payment prompt sent to ${phone}` }
  }

  async verifyPayment(provider: string, providerRef: string): Promise<PaymentStatus> {
    const providerInstance = this.providerRegistry.getProvider(provider)
    return providerInstance.verifyPayment(providerRef)
  }

  async refundPayment(provider: string, transactionId: string, amount?: number): Promise<RefundResponse> {
    const providerInstance = this.providerRegistry.getProvider(provider)
    return providerInstance.refundPayment(transactionId, amount)
  }

  async checkStatus(reference: string): Promise<{
    reference: string
    status: string
    providerRef?: string
    amount?: number
    providerStatus?: PaymentStatus
  }> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { reference },
      include: { paymentRequest: true },
    })
    if (!transaction) {
      return { reference, status: 'NOT_FOUND' }
    }

    if (transaction.status !== 'PENDING') {
      return {
        reference,
        status: transaction.status,
        providerRef: transaction.providerRef || undefined,
        amount: Number(transaction.amount),
      }
    }

    if (transaction.paymentRequest) {
      const provider = this.providerRegistry.getProvider(
        (transaction.metadata as any)?.provider || transaction.paymentRequest.provider || 'MTN_MOMO',
      )

      try {
        const providerStatus = await provider.checkStatus(transaction.reference)
        return {
          reference,
          status: providerStatus.status,
          providerRef: providerStatus.providerRef,
          amount: providerStatus.amount || Number(transaction.amount),
          providerStatus,
        }
      } catch {
        return {
          reference,
          status: 'PENDING',
          providerRef: transaction.providerRef || undefined,
          amount: Number(transaction.amount),
        }
      }
    }

    return {
      reference,
      status: transaction.status,
      providerRef: transaction.providerRef || undefined,
      amount: Number(transaction.amount),
    }
  }

  async handleWebhook(
    providerSlug: string,
    payload: unknown,
    headers: Record<string, string>,
  ): Promise<{ received: boolean; status?: string; reference?: string }> {
    const provider = this.providerRegistry.getProvider(providerSlug)
    const result = await provider.handleWebhook(payload, headers)

    if (!result.providerRef && !result.transactionId) {
      this.logger.warn(`Webhook from ${providerSlug} missing reference`)
      return { received: true }
    }

    const transaction = await this.prisma.transaction.findFirst({
      where: {
        OR: [
          { providerRef: result.providerRef },
          { reference: result.transactionId },
        ],
      },
      include: { paymentRequest: true },
    })

    if (!transaction) {
      this.logger.warn(`Webhook for unknown transaction: ${result.providerRef || result.transactionId}`)
      return { received: true }
    }

    if (transaction.status !== 'PENDING') {
      this.logger.log(`Webhook for already-${transaction.status} transaction: ${transaction.reference}`)
      return { received: true, status: transaction.status, reference: transaction.reference }
    }

    if (result.status === 'SUCCESS') {
      await this.confirmSuccessfulPayment(transaction, result)
    } else {
      await this.confirmFailedPayment(transaction, result)
    }

    return { received: true, status: result.status, reference: transaction.reference }
  }

  async getProviderList(): Promise<{ slug: string; name: string }[]> {
    return this.providerRegistry.getAllProviders().map((p) => ({
      slug: p.providerSlug,
      name: p.providerName,
    }))
  }

  private async confirmSuccessfulPayment(
    transaction: { id: string; userId: string; amount: Prisma.Decimal; reference: string; paymentRequest?: { id: string } | null },
    webhookResult: WebhookResult,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId: transaction.userId } })
      if (!wallet) return

      const newBalance = Number(wallet.balance) + Number(transaction.amount)

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: new Prisma.Decimal(newBalance), lastActivityAt: new Date() },
      })

      await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'SUCCESS',
          providerRef: webhookResult.providerRef || undefined,
          metadata: { webhookConfirmedAt: new Date().toISOString() },
        },
      })

      if (transaction.paymentRequest) {
        await tx.paymentRequest.update({
          where: { id: transaction.paymentRequest.id },
          data: {
            status: 'SUCCESS',
            providerRef: webhookResult.providerRef || undefined,
            callbackData: webhookResult.raw as any,
            callbackReceivedAt: new Date(),
          },
        })
      }

      const userEntry = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: transaction.id,
          entryType: 'DEBIT',
          type: 'DEPOSIT',
          amount: transaction.amount,
          balanceBefore: wallet.balance,
          balanceAfter: new Prisma.Decimal(newBalance),
          reference: `LE:${transaction.reference}:WEBHOOK`,
          description: 'Deposit confirmed via webhook',
        },
      })

      const systemWalletId = await this.getSystemWalletId(tx)
      const systemEntry = await tx.ledgerEntry.create({
        data: {
          walletId: systemWalletId,
          transactionId: transaction.id,
          entryType: 'CREDIT',
          type: 'DEPOSIT',
          amount: transaction.amount,
          balanceBefore: new Prisma.Decimal(0),
          balanceAfter: new Prisma.Decimal(-Number(transaction.amount)),
          counterpartyWalletId: wallet.id,
          reference: `LE:${transaction.reference}:SYS:WB`,
          description: 'Deposit counterparty entry',
        },
      })

      await tx.ledgerEntry.update({
        where: { id: userEntry.id },
        data: { counterpartyEntryId: systemEntry.id },
      })
      await tx.ledgerEntry.update({
        where: { id: systemEntry.id },
        data: { counterpartyEntryId: userEntry.id },
      })
    })

    this.logger.log(`Payment confirmed via webhook: ${transaction.reference}`)
  }

  private async confirmFailedPayment(
    transaction: { id: string; reference: string; paymentRequest?: { id: string } | null },
    webhookResult: WebhookResult,
  ): Promise<void> {
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'FAILED' },
    })

    if (transaction.paymentRequest) {
      await this.prisma.paymentRequest.update({
        where: { id: transaction.paymentRequest.id },
        data: {
          status: 'FAILED',
          providerRef: webhookResult.providerRef || undefined,
          callbackData: webhookResult.raw as any,
          callbackReceivedAt: new Date(),
        },
      })
    }

    this.logger.warn(`Payment failed via webhook: ${transaction.reference}`)
  }

  private async getSystemWalletId(tx: Prisma.TransactionClient): Promise<string> {
    const systemUser = await tx.user.findFirst({
      where: { email: 'system@momoglobal.internal' },
    })
    if (systemUser) {
      const systemWallet = await tx.wallet.findUnique({ where: { userId: systemUser.id } })
      if (systemWallet) return systemWallet.id
    }
    return '00000000-0000-0000-0000-000000000000'
  }

  private generateReference(provider: string): string {
    const prefix = provider === 'MTN_MOMO' ? 'MTN' : provider === 'TELECEL_CASH' ? 'TEL' : 'AIR'
    const timestamp = Date.now().toString(36).toUpperCase()
    const random = Math.random().toString(36).substring(2, 8).toUpperCase()
    return `${prefix}-${timestamp}-${random}`
  }

  private async findUserByPhone(phone: string): Promise<{ id: string } | null> {
    const cleaned = phone.startsWith('+') ? phone : `+${phone}`
    return this.prisma.user.findFirst({
      where: { phone: cleaned },
      select: { id: true },
    })
  }
}
