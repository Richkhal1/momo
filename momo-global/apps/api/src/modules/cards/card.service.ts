import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { Prisma, CardStatus, CardType } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { CardCryptoService } from './services/card-crypto.service'
import { CardAuditService } from './services/card-audit.service'
import { CardProviderRegistry } from './providers/card-provider-registry'
import { CreateCardDto, FundCardDto, CardTransactionsDto, PurchaseCardDto } from './dto'

@Injectable()
export class CardService {
  private readonly logger = new Logger(CardService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CardCryptoService,
    private readonly audit: CardAuditService,
    private readonly providerRegistry: CardProviderRegistry,
  ) {}

  async createCard(userId: string, dto: CreateCardDto | null, ipAddress?: string, userAgent?: string): Promise<any> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { kycTier: true, id: true },
    })
    if (!user) throw new NotFoundException('User not found')

    const cardType = dto?.cardType || CardType.REUSABLE
    const currency = dto?.currency || 'USD'

    const provider = this.providerRegistry.getDefaultProvider()

    const providerResult = await provider.createCard({
      cardType,
      currency,
      name: dto?.name,
      spendingLimit: dto?.spendingLimit,
      monthlyLimit: dto?.monthlyLimit,
    })

    if (!providerResult.success) {
      throw new BadRequestException(providerResult.message || 'Provider failed to create card')
    }

    const panEncrypted = this.crypto.encrypt(providerResult.pan)
    const cvvEncrypted = this.crypto.encrypt(providerResult.cvv)

    const expiresAt = new Date(
      providerResult.expiryYear,
      providerResult.expiryMonth - 1,
      1,
    )
    expiresAt.setMonth(expiresAt.getMonth() + 1)
    expiresAt.setDate(0)

    const cardProvider = await this.prisma.cardProvider.findFirst({
      where: { name: provider.providerSlug as any },
    })

    const card = await this.prisma.virtualCard.create({
      data: {
        userId,
        providerId: cardProvider?.id || 'provider-placeholder',
        providerCardId: providerResult.providerCardId,
        lastFour: providerResult.lastFour,
        panCiphertext: panEncrypted.ciphertext,
        panKmsKeyVersion: panEncrypted.kmsKeyVersion,
        cvvCiphertext: cvvEncrypted.ciphertext,
        cvvKmsKeyVersion: cvvEncrypted.kmsKeyVersion,
        expiryMonth: providerResult.expiryMonth,
        expiryYear: providerResult.expiryYear,
        brand: providerResult.brand,
        cardType,
        name: dto?.name || null,
        currency,
        balance: 0,
        spendingLimit: dto?.spendingLimit ? new Prisma.Decimal(dto.spendingLimit) : null,
        monthlyLimit: dto?.monthlyLimit ? new Prisma.Decimal(dto.monthlyLimit) : null,
        status: 'ACTIVE',
        expiresAt,
      },
    })

    await this.audit.log(userId, 'CARD_CREATED', card.id, {
      newValues: {
        cardType,
        brand: providerResult.brand,
        lastFour: providerResult.lastFour,
        currency,
      },
      ipAddress,
      userAgent,
    })

    this.logger.log(`Card created: ${card.id} (${cardType}) for user ${userId}`)

    if (dto?.initialTopup && dto.initialTopup > 0) {
      await this.topUpCard(userId, card.id, {
        amount: dto.initialTopup,
        description: 'Initial topup',
      })
    }

    return {
      id: card.id,
      lastFour: card.lastFour,
      brand: card.brand,
      cardType: card.cardType,
      name: card.name,
      currency: card.currency,
      maskedPan: this.crypto.maskPan(card.lastFour),
      status: card.status,
      expiryMonth: card.expiryMonth,
      expiryYear: card.expiryYear,
      spendingLimit: card.spendingLimit ? Number(card.spendingLimit) : null,
      monthlyLimit: card.monthlyLimit ? Number(card.monthlyLimit) : null,
      balance: Number(card.balance),
      issuedAt: card.issuedAt,
      expiresAt: card.expiresAt,
    }
  }

  async getCards(userId: string): Promise<any[]> {
    const cards = await this.prisma.virtualCard.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        lastFour: true,
        brand: true,
        cardType: true,
        name: true,
        currency: true,
        status: true,
        expiryMonth: true,
        expiryYear: true,
        balance: true,
        spendingLimit: true,
        monthlyLimit: true,
        issuedAt: true,
        expiresAt: true,
        frozenAt: true,
        closedAt: true,
      },
    })

    return cards.map((card) => ({
      ...card,
      maskedPan: this.crypto.maskPan(card.lastFour),
      balance: Number(card.balance),
      spendingLimit: card.spendingLimit ? Number(card.spendingLimit) : null,
      monthlyLimit: card.monthlyLimit ? Number(card.monthlyLimit) : null,
    }))
  }

  async getCard(userId: string, cardId: string): Promise<any> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')

    return {
      id: card.id,
      lastFour: card.lastFour,
      brand: card.brand,
      cardType: card.cardType,
      name: card.name,
      currency: card.currency,
      maskedPan: this.crypto.maskPan(card.lastFour),
      status: card.status,
      expiryMonth: card.expiryMonth,
      expiryYear: card.expiryYear,
      balance: Number(card.balance),
      spendingLimit: card.spendingLimit ? Number(card.spendingLimit) : null,
      monthlyLimit: card.monthlyLimit ? Number(card.monthlyLimit) : null,
      issuedAt: card.issuedAt,
      expiresAt: card.expiresAt,
      frozenAt: card.frozenAt,
      closedAt: card.closedAt,
      lastActivityAt: card.lastActivityAt,
    }
  }

  async getCardBalance(userId: string, cardId: string): Promise<{ balance: number; currency: string }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')

    return { balance: Number(card.balance), currency: card.currency }
  }

  async revealPan(userId: string, cardId: string, context?: { ipAddress?: string; userAgent?: string }): Promise<{ pan: string }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status !== 'ACTIVE' && card.status !== 'FROZEN') {
      throw new BadRequestException('Card is not active')
    }

    const pan = this.crypto.decrypt(card.panCiphertext, card.panKmsKeyVersion)

    await this.audit.logPanReveal(userId, cardId, {
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      reason: 'user_request',
    })

    return { pan }
  }

  async revealCvv(userId: string, cardId: string, context?: { ipAddress?: string; userAgent?: string }): Promise<{ cvv: string }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status !== 'ACTIVE' && card.status !== 'FROZEN') {
      throw new BadRequestException('Card is not active')
    }

    const cvv = this.crypto.decrypt(card.cvvCiphertext, card.cvvKmsKeyVersion)

    await this.audit.logCvvReveal(userId, cardId, {
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
      reason: 'user_request',
    })

    return { cvv }
  }

  async freezeCard(
    userId: string,
    cardId: string,
    context?: { ipAddress?: string; userAgent?: string },
  ): Promise<{ id: string; status: string; frozenAt: Date }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status === 'FROZEN') throw new BadRequestException('Card is already frozen')
    if (card.status === 'CLOSED' || card.status === 'EXPIRED') {
      throw new BadRequestException(`Cannot freeze a ${card.status.toLowerCase()} card`)
    }

    const provider = this.providerRegistry.getDefaultProvider()
    if (card.providerCardId) {
      await provider.freezeCard(card.providerCardId)
    }

    const updated = await this.prisma.virtualCard.update({
      where: { id: cardId },
      data: { status: 'FROZEN', frozenAt: new Date() },
    })

    await this.audit.log(userId, 'CARD_FROZEN', cardId, {
      oldValues: { status: 'ACTIVE' },
      newValues: { status: 'FROZEN' },
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    })

    return { id: updated.id, status: updated.status, frozenAt: updated.frozenAt! }
  }

  async unfreezeCard(
    userId: string,
    cardId: string,
    context?: { ipAddress?: string; userAgent?: string },
  ): Promise<{ id: string; status: string }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status !== 'FROZEN') throw new BadRequestException('Card is not frozen')
    if (card.expiresAt < new Date()) throw new BadRequestException('Card has expired')

    const provider = this.providerRegistry.getDefaultProvider()
    if (card.providerCardId) {
      await provider.unfreezeCard(card.providerCardId)
    }

    const updated = await this.prisma.virtualCard.update({
      where: { id: cardId },
      data: { status: 'ACTIVE', frozenAt: null },
    })

    await this.audit.log(userId, 'CARD_UNFROZEN', cardId, {
      oldValues: { status: 'FROZEN' },
      newValues: { status: 'ACTIVE' },
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    })

    return { id: updated.id, status: updated.status }
  }

  async terminateCard(
    userId: string,
    cardId: string,
    context?: { ipAddress?: string; userAgent?: string },
  ): Promise<{ id: string; status: string; closedAt: Date }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status === 'CLOSED') throw new BadRequestException('Card is already closed')
    if (card.status === 'EXPIRED') throw new BadRequestException('Card has already expired')

    const provider = this.providerRegistry.getDefaultProvider()
    if (card.providerCardId) {
      await provider.terminateCard(card.providerCardId)
    }

    const now = new Date()
    const updated = await this.prisma.virtualCard.update({
      where: { id: cardId },
      data: { status: 'CLOSED', closedAt: now },
    })

    await this.audit.log(userId, 'CARD_TERMINATED', cardId, {
      oldValues: { status: card.status },
      newValues: { status: 'CLOSED' },
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    })

    this.logger.log(`Card ${cardId} terminated by user ${userId}`)
    return { id: updated.id, status: updated.status, closedAt: now }
  }

  async topUpCard(
    userId: string,
    cardId: string,
    dto: FundCardDto,
    context?: { ipAddress?: string; userAgent?: string },
  ): Promise<{
    reference: string
    amount: number
    amountUsd: number
    exchangeRate: number
    fee: number
    status: string
  }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status !== 'ACTIVE' && card.status !== 'FROZEN') {
      throw new BadRequestException('Card is not active')
    }

    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    const amount = Number(dto.amount)
    const availableBalance = Number(wallet.balance) - Number(wallet.holdBalance)
    if (amount > availableBalance) {
      throw new BadRequestException('Insufficient wallet balance')
    }

    const exchangeRateObj = await this.prisma.exchangeRate.findFirst({
      where: {
        fromCurrency: 'GHS',
        toCurrency: card.currency,
        validTo: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    })
    const exchangeRate = exchangeRateObj ? Number(exchangeRateObj.rate) : 10.0
    const amountUsd = amount / exchangeRate
    const fee = amount * 0.01

    const reference = dto.idempotencyKey || `CT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`

    const existingTx = await this.prisma.transaction.findUnique({
      where: { reference },
    })
    if (existingTx) throw new BadRequestException('Duplicate idempotency key')

    const provider = this.providerRegistry.getDefaultProvider()

    const providerResult = await provider.topUpCard(
      card.providerCardId!,
      amountUsd,
      card.currency,
    )

    if (!providerResult.success) {
      throw new BadRequestException(providerResult.message || 'Provider topup failed')
    }

    await this.prisma.$transaction(async (tx) => {
      const totalDeduction = amount + fee

      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: new Prisma.Decimal(Number(wallet.balance) - totalDeduction),
          lastActivityAt: new Date(),
        },
      })

      const txRecord = await tx.transaction.create({
        data: {
          userId,
          type: 'CARD_TOPUP',
          status: 'SUCCESS',
          amount: new Prisma.Decimal(amount),
          feeAmount: new Prisma.Decimal(fee),
          currency: 'GHS',
          reference,
          description: dto.description || `Topup card ${card.lastFour}`,
          metadata: {
            cardId,
            exchangeRate,
            amountUsd,
            providerRef: providerResult.providerRef,
          },
        },
      })

      const userBalanceAfter = Number(wallet.balance) - totalDeduction

      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: txRecord.id,
          entryType: 'CREDIT',
          type: 'CARD_TOPUP',
          amount: new Prisma.Decimal(totalDeduction),
          balanceBefore: wallet.balance,
          balanceAfter: new Prisma.Decimal(userBalanceAfter),
          reference: `LE:${txRecord.reference}:USER`,
          description: `Topup card ${card.lastFour}`,
        },
      })

      const cardNewBalance = Number(card.balance) + amountUsd

      await tx.virtualCard.update({
        where: { id: cardId },
        data: {
          balance: new Prisma.Decimal(cardNewBalance),
          lastActivityAt: new Date(),
        },
      })

      await tx.cardTopup.create({
        data: {
          cardId,
          transactionId: txRecord.id,
          amount: new Prisma.Decimal(amount),
          currency: 'GHS',
          exchangeRate: new Prisma.Decimal(exchangeRate),
          amountUsd: new Prisma.Decimal(amountUsd),
          feeAmount: new Prisma.Decimal(fee),
          reference: `CT-${txRecord.reference}`,
        },
      })

      await tx.cardTransaction.create({
        data: {
          cardId,
          type: 'TOPUP',
          amount: new Prisma.Decimal(amountUsd),
          currency: card.currency,
          status: 'COMPLETED',
          providerRef: providerResult.providerRef,
          description: dto.description || 'Card topup',
          runningBalance: new Prisma.Decimal(cardNewBalance),
        },
      })
    })

    await this.audit.log(userId, 'CARD_TOPUP', cardId, {
      newValues: { amount, amountUsd, exchangeRate, fee },
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    })

    this.logger.log(`Card ${cardId} topped up: GHS ${amount} → ${card.currency} ${amountUsd.toFixed(2)}`)

    return {
      reference,
      amount,
      amountUsd,
      exchangeRate,
      fee,
      status: 'SUCCESS',
    }
  }

  async purchaseCard(
    userId: string,
    cardId: string,
    dto: PurchaseCardDto,
    context?: { ipAddress?: string; userAgent?: string },
  ): Promise<{
    reference: string
    amount: number
    merchant?: string
    merchantCategory?: string
    runningBalance: number
    status: string
    transactionDate: Date
  }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')
    if (card.status !== 'ACTIVE') {
      throw new BadRequestException(`Card is ${card.status.toLowerCase()}, must be ACTIVE to spend`)
    }

    const amount = Number(dto.amount)
    const currentBalance = Number(card.balance)

    if (amount > currentBalance) {
      throw new BadRequestException(
        `Insufficient card balance. Available: ${card.currency} ${currentBalance.toFixed(2)}, Requested: ${card.currency} ${amount.toFixed(2)}`,
      )
    }

    const newBalance = currentBalance - amount
    const reference = dto.idempotencyKey || `CP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    const providerRef = `PR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`

    await this.prisma.$transaction(async (tx) => {
      await tx.virtualCard.update({
        where: { id: cardId },
        data: {
          balance: new Prisma.Decimal(newBalance),
          lastActivityAt: new Date(),
        },
      })

      await tx.cardTransaction.create({
        data: {
          cardId,
          type: 'PURCHASE',
          amount: new Prisma.Decimal(amount),
          currency: card.currency,
          status: 'COMPLETED',
          merchant: dto.merchant || null,
          merchantCategory: dto.merchantCategory || null,
          merchantId: dto.merchantId || null,
          providerRef,
          description: dto.description || (dto.merchant ? `Purchase at ${dto.merchant}` : 'Card purchase'),
          runningBalance: new Prisma.Decimal(newBalance),
        },
      })
    })

    await this.audit.log(userId, 'CARD_PURCHASE', cardId, {
      newValues: { amount, merchant: dto.merchant, merchantCategory: dto.merchantCategory, newBalance },
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    })

    this.logger.log(`Card ${cardId} purchase: ${card.currency} ${amount} at ${dto.merchant || 'unknown'}`)

    return {
      reference,
      amount,
      merchant: dto.merchant,
      merchantCategory: dto.merchantCategory,
      runningBalance: newBalance,
      status: 'COMPLETED',
      transactionDate: new Date(),
    }
  }

  async getCardTransactions(
    userId: string,
    cardId: string,
    query: CardTransactionsDto,
  ): Promise<{ data: any[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    })
    if (!card) throw new NotFoundException('Card not found')

    const where: Prisma.CardTransactionWhereInput = { cardId }

    if (query.type) where.type = query.type as any
    if (query.startDate || query.endDate) {
      where.transactionDate = {}
      if (query.startDate) where.transactionDate.gte = new Date(query.startDate)
      if (query.endDate) where.transactionDate.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [transactions, total] = await Promise.all([
      this.prisma.cardTransaction.findMany({
        where,
        orderBy: { transactionDate: query.sort || 'desc' },
        skip,
        take,
      }),
      this.prisma.cardTransaction.count({ where }),
    ])

    return {
      data: transactions.map((tx) => ({
        ...tx,
        amount: Number(tx.amount),
        runningBalance: Number(tx.runningBalance),
      })),
      meta: {
        total,
        page: query.page || 1,
        limit: query.limit || 20,
        totalPages: Math.ceil(total / (query.limit || 20)),
      },
    }
  }

  async syncCardBalances(): Promise<{ synced: number; failed: number }> {
    const cards = await this.prisma.virtualCard.findMany({
      where: {
        status: { in: ['ACTIVE', 'FROZEN'] },
        providerCardId: { not: null },
      },
    })

    let synced = 0
    let failed = 0

    const provider = this.providerRegistry.getDefaultProvider()

    for (const card of cards) {
      try {
        const balance = await provider.getBalance(card.providerCardId!)
        await this.prisma.virtualCard.update({
          where: { id: card.id },
          data: { balance: new Prisma.Decimal(balance.balance) },
        })
        synced++
      } catch (error: any) {
        this.logger.error(`Failed to sync balance for card ${card.id}: ${error.message}`)
        failed++
      }
    }

    this.logger.log(`Balance sync: ${synced} synced, ${failed} failed`)
    return { synced, failed }
  }
}
