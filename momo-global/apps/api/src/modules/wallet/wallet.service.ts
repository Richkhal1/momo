import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { Prisma, TransactionStatus } from '@prisma/client'
import { v4 as uuidv4, v5 as uuidv5 } from 'uuid'
import { PrismaService } from '../../prisma/prisma.service'
import {
  CreateDepositDto,
  ConfirmDepositDto,
  CreateWithdrawalDto,
  ConfirmWithdrawalDto,
  TransferDto,
  GetTransactionsDto,
  ReverseTransactionDto,
} from './dto'

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name)

  constructor(private prisma: PrismaService) {}

  async createWallet(userId: string): Promise<{ id: string; balance: number; currency: string }> {
    const existing = await this.prisma.wallet.findUnique({ where: { userId } })
    if (existing) {
      return {
        id: existing.id,
        balance: Number(existing.balance),
        currency: existing.currency,
      }
    }

    const wallet = await this.prisma.wallet.create({
      data: {
        userId,
        balance: 0,
        holdBalance: 0,
        currency: 'GHS',
        dailyLimit: 50000,
        monthlyLimit: 500000,
        isActive: true,
      },
    })

    this.logger.log(`Wallet created for user ${userId}`)
    return { id: wallet.id, balance: Number(wallet.balance), currency: wallet.currency }
  }

  async getBalance(userId: string): Promise<{
    walletId: string
    balance: number
    holdBalance: number
    availableBalance: number
    currency: string
    dailyLimit: number
    monthlyLimit: number
    dailyVolume: number
    monthlyVolume: number
  }> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    if (!wallet.isActive) throw new ForbiddenException('Wallet is deactivated')

    return {
      walletId: wallet.id,
      balance: Number(wallet.balance),
      holdBalance: Number(wallet.holdBalance),
      availableBalance: Number(wallet.balance) - Number(wallet.holdBalance),
      currency: wallet.currency,
      dailyLimit: Number(wallet.dailyLimit),
      monthlyLimit: Number(wallet.monthlyLimit),
      dailyVolume: Number(wallet.dailyVolume),
      monthlyVolume: Number(wallet.monthlyVolume),
    }
  }

  async requestDeposit(userId: string, dto: CreateDepositDto): Promise<{
    reference: string
    amount: number
    status: string
    provider: string
    checkoutUrl?: string
  }> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    if (!wallet.isActive) throw new ForbiddenException('Wallet is deactivated')

    const reference = dto.idempotencyKey || this.generateReference('DEP')

    const existingTx = await this.prisma.transaction.findUnique({
      where: { reference },
    })
    if (existingTx) {
      throw new ConflictException('Duplicate idempotency key')
    }

    const transaction = await this.prisma.$transaction(async (tx) => {
      const status: TransactionStatus = dto.autoConfirm ? 'SUCCESS' : 'PENDING'

      const txRecord = await tx.transaction.create({
        data: {
          userId,
          type: 'DEPOSIT',
          status,
          amount: new Prisma.Decimal(dto.amount),
          currency: 'GHS',
          reference,
          description: dto.description || `Deposit via ${dto.provider}`,
          callbackUrl: dto.callbackUrl || null,
          metadata: {
            provider: dto.provider,
            momoMsisdn: dto.momoMsisdn || null,
            network: dto.network || null,
            autoConfirm: dto.autoConfirm || false,
          },
          paymentRequest: {
            create: {
              provider: dto.provider,
              amount: new Prisma.Decimal(dto.amount),
              currency: 'GHS',
              status,
              momoMsisdn: dto.momoMsisdn || null,
              network: dto.network || null,
              callbackUrl: dto.callbackUrl || null,
              expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            },
          },
        },
        include: { paymentRequest: true },
      })

      if (dto.autoConfirm) {
        const wallet = await tx.wallet.findUnique({
          where: { userId },
        })
        if (!wallet) throw new NotFoundException('Wallet not found')

        const newBalance = Number(wallet.balance) + Number(dto.amount)

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: new Prisma.Decimal(newBalance),
            lastActivityAt: new Date(),
          },
        })

        const userEntryRef = `LE:${reference}:USER`
        const systemEntryRef = `LE:${reference}:SYS`

        const userEntry = await tx.ledgerEntry.create({
          data: {
            walletId: wallet.id,
            transactionId: txRecord.id,
            entryType: 'DEBIT',
            type: 'DEPOSIT',
            amount: new Prisma.Decimal(dto.amount),
            balanceBefore: wallet.balance,
            balanceAfter: new Prisma.Decimal(newBalance),
            reference: userEntryRef,
            description: txRecord.description,
          },
        })

        const systemWalletId = await this.getSystemWalletId(tx)

        const systemEntry = await tx.ledgerEntry.create({
          data: {
            walletId: systemWalletId,
            transactionId: txRecord.id,
            entryType: 'CREDIT',
            type: 'DEPOSIT',
            amount: new Prisma.Decimal(dto.amount),
            balanceBefore: new Prisma.Decimal(0),
            balanceAfter: new Prisma.Decimal(-Number(dto.amount)),
            counterpartyWalletId: wallet.id,
            reference: systemEntryRef,
            description: `Deposit to user ${userId}`,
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

        await this.recordDailyVolume(tx, wallet.id, Number(dto.amount))
      }

      return txRecord
    })

    this.logger.log(`Deposit request ${reference}: GHS ${dto.amount}`)

    return {
      reference,
      amount: dto.amount,
      status: transaction.status,
      provider: dto.provider,
    }
  }

  async confirmDeposit(dto: ConfirmDepositDto): Promise<{ reference: string; status: string }> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { reference: dto.reference },
      include: { paymentRequest: true, ledgerEntries: true },
    })
    if (!transaction) throw new NotFoundException('Transaction not found')
    if (transaction.status !== 'PENDING') {
      throw new BadRequestException(`Transaction already ${transaction.status.toLowerCase()}`)
    }

    if (dto.status === 'FAILED') {
      await this.prisma.$transaction(async (tx) => {
        await tx.transaction.update({
          where: { id: transaction.id },
          data: {
            status: 'FAILED',
            providerRef: dto.providerRef || null,
            metadata: {
              ...(transaction.metadata as any),
              callbackData: dto.callbackData,
              failureAt: new Date().toISOString(),
            },
          },
        })
        if (transaction.paymentRequest) {
          await tx.paymentRequest.update({
            where: { id: transaction.paymentRequest.id },
            data: {
              status: 'FAILED',
              providerRef: dto.providerRef || null,
              callbackData: dto.callbackData,
              callbackReceivedAt: new Date(),
            },
          })
        }
      })

      this.logger.warn(`Deposit ${dto.reference} FAILED`)
      return { reference: dto.reference, status: 'FAILED' }
    }

    await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { userId: transaction.userId },
      })
      if (!wallet) throw new NotFoundException('Wallet not found')

      const newBalance = Number(wallet.balance) + Number(transaction.amount)

      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: new Prisma.Decimal(newBalance),
          lastActivityAt: new Date(),
        },
      })

      await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'SUCCESS',
          providerRef: dto.providerRef || null,
          metadata: {
            ...(transaction.metadata as any),
            callbackData: dto.callbackData,
            confirmedAt: new Date().toISOString(),
          },
        },
      })

      if (transaction.paymentRequest) {
        await tx.paymentRequest.update({
          where: { id: transaction.paymentRequest.id },
          data: {
            status: 'SUCCESS',
            providerRef: dto.providerRef || null,
            callbackData: dto.callbackData,
            callbackReceivedAt: new Date(),
          },
        })
      }

      const userEntryRef = `LE:${transaction.reference}:USER`
      const systemEntryRef = `LE:${transaction.reference}:SYS`

      const userEntry = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: transaction.id,
          entryType: 'DEBIT',
          type: 'DEPOSIT',
          amount: transaction.amount,
          balanceBefore: new Prisma.Decimal(Number(wallet.balance)),
          balanceAfter: new Prisma.Decimal(newBalance),
          reference: userEntryRef,
          description: transaction.description,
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
          reference: systemEntryRef,
          description: `Deposit to user ${transaction.userId}`,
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

      await this.recordDailyVolume(tx, wallet.id, Number(transaction.amount))
    })

    this.logger.log(`Deposit ${dto.reference} confirmed SUCCESS`)
    return { reference: dto.reference, status: 'SUCCESS' }
  }

  async requestWithdrawal(userId: string, dto: CreateWithdrawalDto): Promise<{
    reference: string
    amount: number
    status: string
    estimatedFee: number
  }> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    if (!wallet.isActive) throw new ForbiddenException('Wallet is deactivated')

    const amount = Number(dto.amount)
    const availableBalance = Number(wallet.balance) - Number(wallet.holdBalance)

    if (amount > availableBalance) {
      throw new BadRequestException(
        `Insufficient available balance. Available: GHS ${availableBalance.toFixed(2)}, Requested: GHS ${amount.toFixed(2)}`,
      )
    }

    const fee = this.calculateWithdrawalFee(amount, dto.destinationType)
    const totalDeduction = amount + fee

    if (totalDeduction > availableBalance) {
      throw new BadRequestException(
        `Insufficient balance including fee (GHS ${fee.toFixed(2)} fee). Available: GHS ${availableBalance.toFixed(2)}`,
      )
    }

    await this.checkLimits(wallet, totalDeduction)

    const reference = dto.idempotencyKey || this.generateReference('WD')

    const existingTx = await this.prisma.transaction.findUnique({
      where: { reference },
    })
    if (existingTx) {
      throw new ConflictException('Duplicate idempotency key')
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          holdBalance: new Prisma.Decimal(Number(wallet.holdBalance) + totalDeduction),
          lastActivityAt: new Date(),
        },
      })

      await tx.transaction.create({
        data: {
          userId,
          type: 'WITHDRAWAL',
          status: 'PENDING',
          amount: new Prisma.Decimal(amount),
          feeAmount: new Prisma.Decimal(fee),
          currency: 'GHS',
          reference,
          description: dto.description || `Withdrawal via ${dto.destinationType}`,
          metadata: {
            destinationType: dto.destinationType,
            accountId: dto.accountId || null,
            momoMsisdn: dto.momoMsisdn || null,
            network: dto.network || null,
            fee,
          },
        },
      })
    })

    this.logger.log(`Withdrawal request ${reference}: GHS ${amount} (fee: GHS ${fee})`)
    return { reference, amount, status: 'PENDING', estimatedFee: fee }
  }

  async confirmWithdrawal(dto: ConfirmWithdrawalDto): Promise<{ reference: string; status: string }> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { reference: dto.reference },
    })
    if (!transaction) throw new NotFoundException('Transaction not found')
    if (transaction.status !== 'PENDING') {
      throw new BadRequestException(`Transaction already ${transaction.status.toLowerCase()}`)
    }
    if (transaction.type !== 'WITHDRAWAL') {
      throw new BadRequestException('Transaction is not a withdrawal')
    }

    const totalAmount = Number(transaction.amount) + Number(transaction.feeAmount)

    if (dto.status === 'FAILED') {
      await this.prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({
          where: { userId: transaction.userId },
        })
        if (!wallet) throw new NotFoundException('Wallet not found')

        const newHoldBalance = Number(wallet.holdBalance) - totalAmount

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { holdBalance: new Prisma.Decimal(Math.max(0, newHoldBalance)) },
        })

        await tx.transaction.update({
          where: { id: transaction.id },
          data: {
            status: 'FAILED',
            providerRef: dto.providerRef || null,
            metadata: {
              ...(transaction.metadata as any),
              failureReason: dto.failureReason,
              failedAt: new Date().toISOString(),
            },
          },
        })
      })

      this.logger.warn(`Withdrawal ${dto.reference} FAILED: ${dto.failureReason}`)
      return { reference: dto.reference, status: 'FAILED' }
    }

    await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { userId: transaction.userId },
      })
      if (!wallet) throw new NotFoundException('Wallet not found')

      const newBalance = Number(wallet.balance) - totalAmount
      const newHoldBalance = Number(wallet.holdBalance) - totalAmount

      if (newBalance < 0) {
        throw new BadRequestException('Insufficient balance after hold release')
      }

      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: new Prisma.Decimal(newBalance),
          holdBalance: new Prisma.Decimal(Math.max(0, newHoldBalance)),
          lastActivityAt: new Date(),
        },
      })

      await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'SUCCESS',
          providerRef: dto.providerRef || null,
          metadata: {
            ...(transaction.metadata as any),
            confirmedAt: new Date().toISOString(),
          },
        },
      })

      const userEntryRef = `LE:${transaction.reference}:USER`
      const systemEntryRef = `LE:${transaction.reference}:SYS`

      const userEntry = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: transaction.id,
          entryType: 'CREDIT',
          type: 'WITHDRAWAL',
          amount: transaction.amount,
          balanceBefore: new Prisma.Decimal(Number(wallet.balance) + totalAmount),
          balanceAfter: new Prisma.Decimal(newBalance),
          reference: userEntryRef,
          description: transaction.description,
        },
      })

      const systemWalletId = await this.getSystemWalletId(tx)

      const systemEntry = await tx.ledgerEntry.create({
        data: {
          walletId: systemWalletId,
          transactionId: transaction.id,
          entryType: 'DEBIT',
          type: 'WITHDRAWAL',
          amount: transaction.amount,
          balanceBefore: new Prisma.Decimal(0),
          balanceAfter: new Prisma.Decimal(Number(transaction.amount)),
          counterpartyWalletId: wallet.id,
          reference: systemEntryRef,
          description: `Withdrawal from user ${transaction.userId}`,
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

      if (Number(transaction.feeAmount) > 0) {
        await this.recordFeeEntry(tx, transaction.id, wallet.id, Number(transaction.feeAmount))
      }

      await this.recordDailyVolume(tx, wallet.id, totalAmount)
    })

    this.logger.log(`Withdrawal ${dto.reference} confirmed SUCCESS`)
    return { reference: dto.reference, status: 'SUCCESS' }
  }

  async transfer(fromUserId: string, dto: TransferDto): Promise<{
    reference: string
    amount: number
    status: string
  }> {
    const fromWallet = await this.prisma.wallet.findUnique({
      where: { userId: fromUserId },
    })
    if (!fromWallet) throw new NotFoundException('Sender wallet not found')
    if (!fromWallet.isActive) throw new ForbiddenException('Sender wallet is deactivated')

    const toWallet = await this.prisma.wallet.findUnique({
      where: { id: dto.recipientWalletId },
    })
    if (!toWallet) throw new NotFoundException('Recipient wallet not found')
    if (!toWallet.isActive) throw new ForbiddenException('Recipient wallet is deactivated')

    if (fromWallet.id === toWallet.id) {
      throw new BadRequestException('Cannot transfer to self')
    }

    const amount = Number(dto.amount)
    const availableBalance = Number(fromWallet.balance) - Number(fromWallet.holdBalance)

    if (amount > availableBalance) {
      throw new BadRequestException(
        `Insufficient balance. Available: GHS ${availableBalance.toFixed(2)}`,
      )
    }

    await this.checkLimits(fromWallet, amount)

    const reference = this.generateReference('TFR')

    await this.prisma.$transaction(async (tx) => {
      const fromUpdated = await tx.wallet.update({
        where: { id: fromWallet.id },
        data: {
          balance: new Prisma.Decimal(Number(fromWallet.balance) - amount),
          lastActivityAt: new Date(),
        },
      })

      const toUpdated = await tx.wallet.update({
        where: { id: toWallet.id },
        data: {
          balance: new Prisma.Decimal(Number(toWallet.balance) + amount),
          lastActivityAt: new Date(),
        },
      })

      const txRecord = await tx.transaction.create({
        data: {
          userId: fromUserId,
          type: 'TRANSFER',
          status: 'SUCCESS',
          amount: new Prisma.Decimal(amount),
          currency: 'GHS',
          reference,
          description: dto.description || 'Wallet transfer',
        },
      })

      const fromEntryRef = `LE:${reference}:FROM`
      const toEntryRef = `LE:${reference}:TO`

      const fromEntry = await tx.ledgerEntry.create({
        data: {
          walletId: fromWallet.id,
          transactionId: txRecord.id,
          entryType: 'CREDIT',
          type: 'TRANSFER',
          amount: new Prisma.Decimal(-amount),
          balanceBefore: new Prisma.Decimal(Number(fromWallet.balance)),
          balanceAfter: new Prisma.Decimal(Number(fromUpdated.balance)),
          counterpartyWalletId: toWallet.id,
          reference: fromEntryRef,
          description: `Transfer to ${toWallet.id}`,
        },
      })

      const toEntry = await tx.ledgerEntry.create({
        data: {
          walletId: toWallet.id,
          transactionId: txRecord.id,
          entryType: 'DEBIT',
          type: 'TRANSFER',
          amount: new Prisma.Decimal(amount),
          balanceBefore: new Prisma.Decimal(Number(toWallet.balance)),
          balanceAfter: new Prisma.Decimal(Number(toUpdated.balance)),
          counterpartyWalletId: fromWallet.id,
          reference: toEntryRef,
          description: `Transfer from ${fromWallet.id}`,
        },
      })

      await tx.ledgerEntry.update({
        where: { id: fromEntry.id },
        data: { counterpartyEntryId: toEntry.id },
      })
      await tx.ledgerEntry.update({
        where: { id: toEntry.id },
        data: { counterpartyEntryId: fromEntry.id },
      })

      await this.recordDailyVolume(tx, fromWallet.id, amount)
    })

    this.logger.log(`Transfer ${reference}: GHS ${amount} from ${fromUserId} to ${dto.recipientWalletId}`)
    return { reference, amount, status: 'SUCCESS' }
  }

  async getTransactions(userId: string, dto: GetTransactionsDto) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    const where: Prisma.TransactionWhereInput = {
      userId,
    }

    if (dto.type) where.type = dto.type as any
    if (dto.status) where.status = dto.status as any
    if (dto.startDate || dto.endDate) {
      where.createdAt = {}
      if (dto.startDate) where.createdAt.gte = new Date(dto.startDate)
      if (dto.endDate) where.createdAt.lte = new Date(dto.endDate)
    }

    const skip = ((dto.page || 1) - 1) * (dto.limit || 20)
    const take = dto.limit || 20

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: dto.sort || 'desc' },
        skip,
        take,
        select: {
          id: true,
          type: true,
          status: true,
          amount: true,
          feeAmount: true,
          currency: true,
          reference: true,
          description: true,
          providerRef: true,
          createdAt: true,
          updatedAt: true,
          metadata: true,
        },
      }),
      this.prisma.transaction.count({ where }),
    ])

    return {
      data: transactions.map((tx) => ({
        ...tx,
        amount: Number(tx.amount),
        feeAmount: Number(tx.feeAmount),
      })),
      meta: {
        total,
        page: dto.page || 1,
        limit: dto.limit || 20,
        totalPages: Math.ceil(total / (dto.limit || 20)),
      },
    }
  }

  async reverseTransaction(userId: string, transactionId: string, dto: ReverseTransactionDto): Promise<{
    reversalReference: string
    status: string
  }> {
    const originalTx = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { ledgerEntries: true },
    })
    if (!originalTx) throw new NotFoundException('Transaction not found')
    if (originalTx.status === 'REVERSED') {
      throw new BadRequestException('Transaction already reversed')
    }
    if (originalTx.status === 'PENDING') {
      throw new BadRequestException('Cannot reverse a pending transaction')
    }
    if (originalTx.userId !== userId) {
      throw new ForbiddenException('Cannot reverse another user\'s transaction')
    }

    const reference = this.generateReference('REV')

    await this.prisma.$transaction(async (tx) => {
      const reversalTx = await tx.transaction.create({
        data: {
          userId,
          type: 'REVERSAL',
          status: 'SUCCESS',
          amount: originalTx.amount,
          feeAmount: new Prisma.Decimal(0),
          currency: originalTx.currency,
          reference,
          description: dto.reason,
          reversedById: originalTx.id,
          metadata: {
            ...dto.metadata,
            originalReference: originalTx.reference,
            reversedAt: new Date().toISOString(),
          },
        },
      })

      await tx.transaction.update({
        where: { id: originalTx.id },
        data: {
          status: 'REVERSED',
          metadata: {
            ...(originalTx.metadata as any),
            reversalId: reversalTx.id,
            reversalReason: dto.reason,
          },
        },
      })

      for (const entry of originalTx.ledgerEntries) {
        const wallet = await tx.wallet.findUnique({
          where: { id: entry.walletId },
        })
        if (!wallet) continue

        const reversalAmount =
          entry.entryType === 'DEBIT'
            ? -Number(entry.amount)
            : Number(entry.amount)

        const newBalance = Number(wallet.balance) + reversalAmount

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: new Prisma.Decimal(newBalance),
            lastActivityAt: new Date(),
          },
        })

        await tx.ledgerEntry.create({
          data: {
            walletId: wallet.id,
            transactionId: reversalTx.id,
            entryType: entry.entryType === 'DEBIT' ? 'CREDIT' : 'DEBIT',
            type: 'REVERSAL',
            amount: new Prisma.Decimal(Math.abs(reversalAmount)),
            balanceBefore: new Prisma.Decimal(Number(wallet.balance)),
            balanceAfter: new Prisma.Decimal(newBalance),
            reference: `${reference}:${entry.id}`,
            description: `Reversal: ${dto.reason}`,
          },
        })
      }
    })

    this.logger.log(`Transaction ${transactionId} reversed (${reference})`)
    return { reversalReference: reference, status: 'SUCCESS' }
  }

  async getTransactionById(userId: string, transactionId: string): Promise<any> {
    const transaction = await this.prisma.transaction.findFirst({
      where: { id: transactionId, userId },
      include: {
        ledgerEntries: {
          select: {
            id: true,
            entryType: true,
            type: true,
            amount: true,
            balanceBefore: true,
            balanceAfter: true,
            counterpartyWalletId: true,
            reference: true,
            description: true,
            createdAt: true,
          },
        },
        paymentRequest: {
          select: {
            provider: true,
            providerRef: true,
            momoMsisdn: true,
            network: true,
            status: true,
            callbackReceivedAt: true,
          },
        },
      },
    })
    if (!transaction) throw new NotFoundException('Transaction not found')

    return {
      ...transaction,
      amount: Number(transaction.amount),
      feeAmount: Number(transaction.feeAmount),
      ledgerEntries: transaction.ledgerEntries.map((e) => ({
        ...e,
        amount: Number(e.amount),
        balanceBefore: Number(e.balanceBefore),
        balanceAfter: Number(e.balanceAfter),
      })),
    }
  }

  async getWalletStatement(userId: string, startDate?: string, endDate?: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    const where: Prisma.LedgerEntryWhereInput = {
      walletId: wallet.id,
    }
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate)
      if (endDate) where.createdAt.lte = new Date(endDate)
    }

    const entries = await this.prisma.ledgerEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
    })

    return {
      walletId: wallet.id,
      currentBalance: Number(wallet.balance),
      entries: entries.map((e) => ({
        id: e.id,
        entryType: e.entryType,
        type: e.type,
        amount: Number(e.amount),
        balanceBefore: Number(e.balanceBefore),
        balanceAfter: Number(e.balanceAfter),
        reference: e.reference,
        description: e.description,
        createdAt: e.createdAt,
      })),
    }
  }

  async updateLimits(userId: string, dailyLimit: number, monthlyLimit: number): Promise<void> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        dailyLimit: new Prisma.Decimal(dailyLimit),
        monthlyLimit: new Prisma.Decimal(monthlyLimit),
      },
    })
  }

  private async checkLimits(wallet: { id: string; dailyVolume: Prisma.Decimal; monthlyVolume: Prisma.Decimal; dailyLimit: Prisma.Decimal; monthlyLimit: Prisma.Decimal }, amount: number): Promise<void> {
    if (Number(wallet.dailyVolume) + amount > Number(wallet.dailyLimit)) {
      throw new BadRequestException(
        `Daily limit exceeded. Limit: GHS ${Number(wallet.dailyLimit).toFixed(2)}, Remaining: GHS ${Math.max(0, Number(wallet.dailyLimit) - Number(wallet.dailyVolume)).toFixed(2)}`,
      )
    }
    if (Number(wallet.monthlyVolume) + amount > Number(wallet.monthlyLimit)) {
      throw new BadRequestException(
        `Monthly limit exceeded. Limit: GHS ${Number(wallet.monthlyLimit).toFixed(2)}, Remaining: GHS ${Math.max(0, Number(wallet.monthlyLimit) - Number(wallet.monthlyVolume)).toFixed(2)}`,
      )
    }
  }

  private async recordDailyVolume(
    tx: Prisma.TransactionClient,
    walletId: string,
    amount: number,
  ): Promise<void> {
    const wallet = await tx.wallet.findUnique({ where: { id: walletId } })
    if (!wallet) return

    const today = new Date()
    const resetDaily =
      !wallet.lastActivityAt ||
      wallet.lastActivityAt.getDate() !== today.getDate() ||
      wallet.lastActivityAt.getMonth() !== today.getMonth() ||
      wallet.lastActivityAt.getFullYear() !== today.getFullYear()

    const resetMonthly =
      !wallet.lastActivityAt ||
      wallet.lastActivityAt.getMonth() !== today.getMonth() ||
      wallet.lastActivityAt.getFullYear() !== today.getFullYear()

    await tx.wallet.update({
      where: { id: walletId },
      data: {
        dailyVolume: resetDaily
          ? new Prisma.Decimal(amount)
          : new Prisma.Decimal(Number(wallet.dailyVolume) + amount),
        monthlyVolume: resetMonthly
          ? new Prisma.Decimal(amount)
          : new Prisma.Decimal(Number(wallet.monthlyVolume) + amount),
      },
    })
  }

  private async recordFeeEntry(
    tx: Prisma.TransactionClient,
    transactionId: string,
    walletId: string,
    fee: number,
  ): Promise<void> {
    const feeRef = `FEE:${transactionId}`

    await tx.ledgerEntry.create({
      data: {
        walletId,
        transactionId,
        entryType: 'CREDIT',
        type: 'FEE',
        amount: new Prisma.Decimal(fee),
        balanceBefore: new Prisma.Decimal(0),
        balanceAfter: new Prisma.Decimal(-fee),
        reference: feeRef,
        description: 'Transaction fee',
      },
    })
  }

  private async getSystemWalletId(tx: Prisma.TransactionClient): Promise<string> {
    const systemUser = await tx.user.findFirst({
      where: { email: 'system@momoglobal.internal' },
    })
    if (systemUser) {
      const systemWallet = await tx.wallet.findUnique({
        where: { userId: systemUser.id },
      })
      if (systemWallet) return systemWallet.id
    }
    return '00000000-0000-0000-0000-000000000000'
  }

  private calculateWithdrawalFee(amount: number, destinationType: string): number {
    if (destinationType === 'MOMO') {
      if (amount <= 50) return 1.00
      if (amount <= 500) return 2.50
      return 5.00
    }
    if (destinationType === 'BANK') {
      return amount * 0.01
    }
    return 0
  }

  private generateReference(prefix: string): string {
    const timestamp = Date.now().toString(36).toUpperCase()
    const random = Math.random().toString(36).substring(2, 8).toUpperCase()
    return `${prefix}-${timestamp}-${random}`
  }
}
