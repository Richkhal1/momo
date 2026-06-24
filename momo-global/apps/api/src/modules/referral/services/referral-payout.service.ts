import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { Prisma, PayoutStatus } from '@prisma/client'
import { PrismaService } from '../../../prisma/prisma.service'
import { PayoutQueryDto, RequestPayoutDto } from '../dto'
import { PayoutSummary } from '../interfaces'

@Injectable()
export class ReferralPayoutService {
  private readonly logger = new Logger(ReferralPayoutService.name)
  private readonly MIN_PAYOUT = 10
  private readonly HOLD_DAYS = 7

  constructor(private readonly prisma: PrismaService) {}

  async requestPayout(userId: string, dto?: RequestPayoutDto) {
    const availableAmount = await this.calculateAvailableForPayout(userId)
    const amount = dto?.amount && dto.amount > 0 ? Math.min(dto.amount, availableAmount) : availableAmount

    if (amount < this.MIN_PAYOUT) {
      throw new BadRequestException(`Minimum payout amount is GHS ${this.MIN_PAYOUT}`)
    }

    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')

    const periodEnd = new Date()
    const periodStart = new Date(periodEnd.getTime() - this.HOLD_DAYS * 24 * 60 * 60 * 1000)

    const payout = await this.prisma.referralPayout.create({
      data: {
        userId,
        amount: new Prisma.Decimal(amount),
        status: 'PENDING',
        periodStart,
        periodEnd,
      },
    })

    const unclaimedRewards = await this.prisma.referralReward.findMany({
      where: {
        userId,
        type: 'COMMISSION',
        claimedAt: null,
        payoutItems: { none: {} },
        AND: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
      select: { id: true, referralId: true, amount: true },
    })

    if (unclaimedRewards.length > 0) {
      await this.prisma.$transaction(
        unclaimedRewards.map((reward) =>
          this.prisma.referralPayoutItem.create({
            data: {
              payoutId: payout.id,
              referralId: reward.referralId,
              rewardId: reward.id,
              amount: reward.amount,
              description: 'Commission payout',
            },
          })
        ),
      )

      await this.prisma.referralReward.updateMany({
        where: { id: { in: unclaimedRewards.map((r) => r.id) } },
        data: { claimedAt: new Date() },
      })
    }

    this.logger.log(`Payout requested: ${amount} GHS for user ${userId} (payout ${payout.id})`)
    return payout
  }

  async getPayouts(userId: string, query: PayoutQueryDto) {
    const where: Prisma.ReferralPayoutWhereInput = { userId }
    if (query.status) where.status = query.status
    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) where.createdAt.gte = new Date(query.startDate)
      if (query.endDate) where.createdAt.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [payouts, total] = await Promise.all([
      this.prisma.referralPayout.findMany({
        where,
        include: {
          items: {
            include: {
              referral: {
                select: { referee: { select: { firstName: true, lastName: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.referralPayout.count({ where }),
    ])

    return {
      data: payouts.map((p) => ({
        ...p,
        amount: Number(p.amount),
        items: p.items.map((i) => ({
          ...i,
          amount: Number(i.amount),
        })),
      })),
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }

  async approvePayout(payoutId: string, adminId: string, notes?: string) {
    const payout = await this.prisma.referralPayout.findUnique({ where: { id: payoutId } })
    if (!payout) throw new NotFoundException('Payout not found')
    if (payout.status !== 'PENDING') throw new BadRequestException('Payout is not pending')

    const updated = await this.prisma.referralPayout.update({
      where: { id: payoutId },
      data: {
        status: 'PROCESSING',
        approvedBy: adminId,
        approvedAt: new Date(),
        notes: notes || null,
      },
    })

    this.logger.log(`Payout ${payoutId} approved by admin ${adminId}`)
    return updated
  }

  async processPayout(payoutId: string) {
    const payout = await this.prisma.referralPayout.findUnique({
      where: { id: payoutId },
      include: { user: { include: { wallet: true } } },
    })
    if (!payout) throw new NotFoundException('Payout not found')
    if (payout.status !== 'PROCESSING') throw new BadRequestException('Payout is not in processing status')

    const wallet = payout.user.wallet
    if (!wallet) throw new NotFoundException('User wallet not found')

    const amount = Number(payout.amount)

    await this.prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: new Prisma.Decimal(Number(wallet.balance) + amount),
          lastActivityAt: new Date(),
        },
      })

      const txRecord = await tx.transaction.create({
        data: {
          userId: payout.userId,
          type: 'COMMISSION_PAYOUT',
          status: 'SUCCESS',
          amount: new Prisma.Decimal(amount),
          currency: 'GHS',
          reference: `PAYOUT-${payoutId.slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
          description: `Referral commission payout — period ${payout.periodStart.toISOString().slice(0, 10)} to ${payout.periodEnd.toISOString().slice(0, 10)}`,
          metadata: { payoutId },
        },
      })

      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          transactionId: txRecord.id,
          entryType: 'CREDIT',
          type: 'COMMISSION_PAYOUT',
          amount: new Prisma.Decimal(amount),
          balanceBefore: wallet.balance,
          balanceAfter: updatedWallet.balance,
          reference: `LE:${txRecord.reference}:PAYOUT`,
          description: `Commission payout ${payoutId.slice(0, 8)}`,
        },
      })

      await tx.referralPayout.update({
        where: { id: payoutId },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
        },
      })
    })

    this.logger.log(`Payout ${payoutId} processed — ${amount} GHS credited to wallet`)
    return { processed: true, payoutId, amount }
  }

  async rejectPayout(payoutId: string, adminId: string, notes: string) {
    const payout = await this.prisma.referralPayout.findUnique({
      where: { id: payoutId },
      include: { items: { select: { rewardId: true } } },
    })
    if (!payout) throw new NotFoundException('Payout not found')
    if (payout.status !== 'PENDING') throw new BadRequestException('Payout is not pending')

    await this.prisma.referralPayout.update({
      where: { id: payoutId },
      data: { status: 'FAILED', notes, updatedAt: new Date() },
    })

    if (payout.items && payout.items.length > 0) {
      const rewardIds = payout.items.map((i: any) => i.rewardId)
      await this.prisma.referralReward.updateMany({
        where: { id: { in: rewardIds } },
        data: { claimedAt: null },
      })
    }

    this.logger.log(`Payout ${payoutId} rejected by admin ${adminId}: ${notes}`)
    return { rejected: true, payoutId }
  }

  async getPayoutSummary(userId: string): Promise<PayoutSummary> {
    const [pendingAgg, paidAgg, failedAgg, lastPayout] = await Promise.all([
      this.prisma.referralPayout.aggregate({
        where: { userId, status: 'PENDING' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.referralPayout.aggregate({
        where: { userId, status: 'COMPLETED' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.referralPayout.aggregate({
        where: { userId, status: 'FAILED' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.referralPayout.findFirst({
        where: { userId, status: 'COMPLETED' },
        orderBy: { processedAt: 'desc' },
        select: { processedAt: true },
      }),
    ])

    const availableForPayout = await this.calculateAvailableForPayout(userId)

    return {
      totalPending: Number(pendingAgg._sum?.amount || 0),
      totalPaid: Number(paidAgg._sum?.amount || 0),
      totalFailed: Number(failedAgg._sum?.amount || 0),
      pendingCount: pendingAgg._count,
      paidCount: paidAgg._count,
      availableForPayout,
      lastPayoutDate: lastPayout?.processedAt || null,
    }
  }

  private async calculateAvailableForPayout(userId: string): Promise<number> {
    const unclaimedRewards = await this.prisma.referralReward.aggregate({
      where: {
        userId,
        type: 'COMMISSION',
        claimedAt: null,
        AND: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
      _sum: { amount: true },
    })

    return Number(unclaimedRewards._sum?.amount || 0)
  }

  async getAllPayouts(query: { status?: PayoutStatus; page?: number; limit?: number; startDate?: string; endDate?: string }) {
    const where: Prisma.ReferralPayoutWhereInput = {}
    if (query.status) where.status = query.status
    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) where.createdAt.gte = new Date(query.startDate)
      if (query.endDate) where.createdAt.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [payouts, total] = await Promise.all([
      this.prisma.referralPayout.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          items: { include: { referral: { select: { referee: { select: { firstName: true, lastName: true } } } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.referralPayout.count({ where }),
    ])

    return {
      data: payouts.map((p) => ({
        ...p,
        amount: Number(p.amount),
        items: p.items.map((i) => ({ ...i, amount: Number(i.amount) })),
      })),
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }
}
