import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionStatus, TransactionType } from '@prisma/client'

@Injectable()
export class AdminRefundService {
  constructor(private prisma: PrismaService) {}

  async list(query: { page?: number; limit?: number; status?: TransactionStatus }) {
    const { page = 1, limit = 20, status } = query
    const where: any = { type: TransactionType.REFUND }
    if (status) where.status = status
    const [data, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          reversedBy: { select: { id: true, reference: true, amount: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.transaction.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async processRefund(transactionId: string, adminUserId: string, reason: string) {
    const original = await this.prisma.transaction.findUnique({ where: { id: transactionId } })
    if (!original) throw new NotFoundException('Transaction not found')
    if (original.type === TransactionType.REFUND) throw new BadRequestException('Cannot refund a refund')
    if (original.status !== TransactionStatus.SUCCESS) throw new BadRequestException('Can only refund successful transactions')

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.transaction.create({
        data: {
          userId: original.userId,
          type: TransactionType.REFUND,
          status: TransactionStatus.PENDING,
          amount: original.amount,
          currency: original.currency,
          feeAmount: 0,
          reference: `REF-${original.reference}-${Date.now()}`,
          description: `Refund: ${reason}`,
          metadata: { originalTransactionId: transactionId, refundedBy: adminUserId, reason },
        },
      })
      await tx.transaction.update({
        where: { id: transactionId },
        data: { reversedById: refund.id },
      })
      return refund
    })
  }

  async approveRefund(refundId: string) {
    const refund = await this.prisma.transaction.findUnique({
      where: { id: refundId },
      include: { user: { include: { wallet: true } } },
    })
    if (!refund) throw new NotFoundException('Refund transaction not found')
    if (refund.type !== TransactionType.REFUND) throw new BadRequestException('Not a refund transaction')
    if (refund.status !== TransactionStatus.PENDING) throw new BadRequestException('Refund already processed')

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId: refund.userId } })
      if (!wallet) throw new NotFoundException('User wallet not found')

      const newBalance = Number(wallet.balance) + Number(refund.amount)
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance, lastActivityAt: new Date() },
      })
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: refund.id,
          entryType: 'CREDIT',
          type: TransactionType.REFUND,
          amount: refund.amount,
          balanceBefore: wallet.balance,
          balanceAfter: newBalance,
          reference: `LEDGER-REF-${refund.id}`,
          description: `Refund approved: ${refund.description || ''}`,
        },
      })
      return tx.transaction.update({
        where: { id: refundId },
        data: { status: TransactionStatus.SUCCESS, completedAt: new Date() },
      })
    })
  }

  async rejectRefund(refundId: string) {
    const refund = await this.prisma.transaction.findUnique({ where: { id: refundId } })
    if (!refund) throw new NotFoundException('Refund not found')
    if (refund.type !== TransactionType.REFUND) throw new BadRequestException('Not a refund transaction')
    if (refund.status !== TransactionStatus.PENDING) throw new BadRequestException('Refund already processed')
    return this.prisma.transaction.update({ where: { id: refundId }, data: { status: TransactionStatus.FAILED } })
  }
}
