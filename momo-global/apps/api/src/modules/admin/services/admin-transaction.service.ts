import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionStatus, TransactionType } from '@prisma/client'

@Injectable()
export class AdminTransactionService {
  constructor(private prisma: PrismaService) {}

  async list(query: {
    status?: TransactionStatus
    type?: TransactionType
    userId?: string
    search?: string
    dateFrom?: string
    dateTo?: string
    page?: number
    limit?: number
  }) {
    const { status, type, userId, search, dateFrom, dateTo, page = 1, limit = 20 } = query
    const where: any = {}
    if (status) where.status = status
    if (type) where.type = type
    if (userId) where.userId = userId
    if (search) where.OR = [{ reference: { contains: search, mode: 'insensitive' } }, { providerRef: { contains: search } }]
    if (dateFrom || dateTo) {
      where.createdAt = {}
      if (dateFrom) where.createdAt.gte = new Date(dateFrom)
      if (dateTo) where.createdAt.lte = new Date(dateTo)
    }
    const [data, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          paymentRequest: { select: { provider: true, providerRef: true, momoMsisdn: true, network: true } },
          fraudChecks: true,
          fraudFlags: true,
          ledgerEntries: { select: { entryType: true, amount: true, balanceAfter: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.transaction.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const tx = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, kycTier: true } },
        paymentRequest: true,
        cardTopup: { include: { card: true } },
        subscriptionPayment: { include: { userSubscription: { include: { subscription: true } } } },
        fraudChecks: { include: { rule: true } },
        fraudFlags: true,
        ledgerEntries: { include: { wallet: { select: { userId: true } } } },
        webhookDeliveries: true,
        reversedBy: true,
        reversals: true,
      },
    })
    if (!tx) throw new NotFoundException('Transaction not found')
    return tx
  }

  async getVolumeStats(days: number = 30) {
    const since = new Date(Date.now() - days * 86_400_000)
    const byType = await this.prisma.transaction.groupBy({
      by: ['type', 'status'],
      where: { createdAt: { gte: since } },
      _count: { id: true },
      _sum: { amount: true, feeAmount: true },
    })
    const byDay = await this.prisma.$queryRaw<Array<{ day: string; volume: number; count: bigint }>>`
      SELECT DATE(created_at) as day, SUM(amount) as volume, COUNT(*) as count
      FROM transactions
      WHERE created_at >= ${since} AND status = 'SUCCESS'::text
      GROUP BY DATE(created_at)
      ORDER BY day ASC
    `
    return { days, byType, byDay: byDay.map((r) => ({ day: r.day, volume: Number(r.volume), count: Number(r.count) })) }
  }
}
