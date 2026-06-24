import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionStatus, CardStatus } from '@prisma/client'

@Injectable()
export class AdminDashboardService {
  constructor(private prisma: PrismaService) {}

  async getMetrics() {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    const [totalUsers, newUsersToday, activeUsersMonth, totalTransactions, pendingTransactions,
      successfulTransactions, totalVolume, todayVolume, todayFees, totalCards, activeCards,
      totalWallets, walletBalanceSum, openTickets, pendingFraudFlags, pendingRefunds] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { createdAt: { gte: todayStart }, deletedAt: null } }),
      this.prisma.session.count({ where: { lastActivityAt: { gte: monthStart }, isActive: true } }),
      this.prisma.transaction.count(),
      this.prisma.transaction.count({ where: { status: TransactionStatus.PENDING } }),
      this.prisma.transaction.count({ where: { status: TransactionStatus.SUCCESS } }),
      this.prisma.transaction.aggregate({ _sum: { amount: true }, where: { status: TransactionStatus.SUCCESS } }),
      this.prisma.transaction.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: todayStart }, status: TransactionStatus.SUCCESS } }),
      this.prisma.transaction.aggregate({ _sum: { feeAmount: true }, where: { createdAt: { gte: todayStart }, status: TransactionStatus.SUCCESS } }),
      this.prisma.virtualCard.count({ where: { deletedAt: null } }),
      this.prisma.virtualCard.count({ where: { status: CardStatus.ACTIVE, deletedAt: null } }),
      this.prisma.wallet.count({ where: { isActive: true } }),
      this.prisma.wallet.aggregate({ _sum: { balance: true }, where: { isActive: true } }),
      this.prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      this.prisma.fraudFlag.count({ where: { resolvedAt: null } }),
      this.prisma.transaction.count({ where: { type: 'REFUND', status: TransactionStatus.PENDING } }),
    ])

    return {
      users: { total: totalUsers, newToday: newUsersToday, activeThisMonth: activeUsersMonth },
      transactions: {
        total: totalTransactions,
        pending: pendingTransactions,
        successful: successfulTransactions,
        totalVolume: totalVolume._sum.amount || 0,
        todayVolume: todayVolume._sum.amount || 0,
        todayFees: todayFees._sum.feeAmount || 0,
      },
      cards: { total: totalCards, active: activeCards },
      wallets: { total: totalWallets, totalBalance: walletBalanceSum._sum.balance || 0 },
      support: { openTickets },
      fraud: { pendingFlags: pendingFraudFlags },
      pendingRefunds,
    }
  }

  async getRevenueSummary(days: number = 30) {
    const since = new Date(Date.now() - days * 86_400_000)
    const fees = await this.prisma.transaction.findMany({
      where: { createdAt: { gte: since }, status: TransactionStatus.SUCCESS, feeAmount: { gt: 0 } },
      select: { feeAmount: true, createdAt: true, type: true },
      orderBy: { createdAt: 'asc' },
    })
    const totalFees = fees.reduce((s, f) => s + Number(f.feeAmount), 0)
    const byDay: Record<string, number> = {}
    for (const f of fees) {
      const day = f.createdAt.toISOString().slice(0, 10)
      byDay[day] = (byDay[day] || 0) + Number(f.feeAmount)
    }
    return { totalFees, days, dailyBreakdown: byDay }
  }

  async getDashboardStats() {
    const [totalUsers, activeCards, totalTransactions, totalVolume] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.virtualCard.count({ where: { status: CardStatus.ACTIVE, deletedAt: null } }),
      this.prisma.transaction.count(),
      this.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { status: TransactionStatus.SUCCESS },
      }),
    ])

    return {
      totalUsers,
      activeCards,
      pendingKyc: 0,
      totalTransactions,
      totalVolumeGhs: totalVolume._sum.amount || 0,
    }
  }

  async getSystemHealth() {
    const [failedJobs, deadQueue, failedDeliveries] = await Promise.all([
      this.prisma.transaction.count({ where: { queueStatus: 'FAILED' } }),
      this.prisma.transaction.count({ where: { queueStatus: 'DEAD' } }),
      this.prisma.notificationDelivery.count({ where: { status: 'FAILED' } }),
    ])
    return {
      queue: { failedJobs, deadQueue },
      notifications: { failedDeliveries },
      status: failedJobs > 10 || deadQueue > 0 || failedDeliveries > 50 ? 'degraded' : 'healthy',
    }
  }
}
