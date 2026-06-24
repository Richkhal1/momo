import { BadRequestException, Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { ReferralQueryDto } from '../dto'
import { ReferralTreeNode, ReferralStats } from '../interfaces'
import { Prisma } from '@prisma/client'

@Injectable()
export class ReferralTrackingService {
  private readonly logger = new Logger(ReferralTrackingService.name)

  constructor(private readonly prisma: PrismaService) {}

  async registerReferral(refereeId: string, code: string, referralLinkId?: string) {
    const link = await this.prisma.referralLink.findUnique({
      where: { code, isActive: true },
      include: { user: { select: { id: true, isActive: true } } },
    })
    if (!link) throw new BadRequestException('Invalid or inactive referral code')
    if (link.userId === refereeId) throw new BadRequestException('Cannot refer yourself')

    const existingReferral = await this.prisma.referral.findUnique({
      where: { refereeId },
    })
    if (existingReferral) throw new BadRequestException('User already referred')

    const referral = await this.prisma.referral.create({
      data: {
        referrerId: link.userId,
        refereeId,
        code,
        level: 1,
        status: 'PENDING',
        referralLinkId: referralLinkId || link.id,
        attributionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    await this.tryAttachMultiLevel(link.userId, refereeId)

    this.logger.log(`Referral registered: ${refereeId} referred by ${link.userId} via code ${code}`)
    return referral
  }

  private async tryAttachMultiLevel(referrerId: string, refereeId: string) {
    const referrerReferral = await this.prisma.referral.findFirst({
      where: { refereeId: referrerId, level: 1 },
    })
    if (!referrerReferral) return

    await this.prisma.referral.create({
      data: {
        referrerId: referrerReferral.referrerId,
        refereeId,
        code: `L2-${referrerReferral.code}`,
        level: 2,
        status: 'PENDING',
        attributionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    this.logger.log(`Level-2 referral created: ${refereeId} via ${referrerReferral.referrerId}`)
  }

  async confirmReferral(refereeId: string) {
    const referrals = await this.prisma.referral.findMany({
      where: { refereeId },
    })
    if (referrals.length === 0) return

    const now = new Date()
    for (const referral of referrals) {
      if (referral.status === 'PENDING') {
        await this.prisma.referral.update({
          where: { id: referral.id },
          data: { status: 'ACTIVE', convertedAt: now, updatedAt: now },
        })
      }
    }
  }

  async getReferrals(userId: string, query: ReferralQueryDto) {
    const where: Prisma.ReferralWhereInput = { referrerId: userId, level: 1 }

    if (query.status) where.status = query.status
    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) where.createdAt.gte = new Date(query.startDate)
      if (query.endDate) where.createdAt.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [referrals, total] = await Promise.all([
      this.prisma.referral.findMany({
        where,
        include: {
          referee: { select: { id: true, firstName: true, lastName: true, phone: true, createdAt: true, kycTier: true } },
          referralRewards: { select: { id: true, amount: true, type: true, createdAt: true } },
        },
        orderBy: { createdAt: query.sort || 'desc' },
        skip,
        take,
      }),
      this.prisma.referral.count({ where }),
    ])

    return {
      data: referrals.map((r) => ({
        id: r.id,
        referee: r.referee,
        code: r.code,
        level: r.level,
        status: r.status,
        rewardGiven: r.rewardGiven,
        convertedAt: r.convertedAt,
        createdAt: r.createdAt,
        totalRewards: r.referralRewards.reduce((sum, rw) => sum + Number(rw.amount), 0),
        rewards: r.referralRewards,
      })),
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }

  async getAllReferrals(userId: string, query: ReferralQueryDto) {
    const where: Prisma.ReferralWhereInput = { referrerId: userId }

    if (query.status) where.status = query.status
    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) where.createdAt.gte = new Date(query.startDate)
      if (query.endDate) where.createdAt.lte = new Date(query.endDate)
    }

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [referrals, total] = await Promise.all([
      this.prisma.referral.findMany({
        where,
        include: {
          referee: { select: { id: true, firstName: true, lastName: true, phone: true } },
        },
        orderBy: { createdAt: query.sort || 'desc' },
        skip,
        take,
      }),
      this.prisma.referral.count({ where }),
    ])

    const direct = referrals.filter((r) => r.level === 1)
    const indirect = referrals.filter((r) => r.level === 2)

    return {
      data: {
        direct: direct.map((r) => ({
          id: r.id,
          referee: r.referee,
          code: r.code,
          status: r.status,
          rewardGiven: r.rewardGiven,
          convertedAt: r.convertedAt,
          createdAt: r.createdAt,
        })),
        indirect: indirect.map((r) => ({
          id: r.id,
          referee: r.referee,
          code: r.code,
          status: r.status,
          convertedAt: r.convertedAt,
          createdAt: r.createdAt,
        })),
      },
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }

  async getReferralTree(userId: string): Promise<ReferralTreeNode[]> {
    const directReferrals = await this.prisma.referral.findMany({
      where: { referrerId: userId, level: 1 },
      include: {
        referee: { select: { id: true, firstName: true, lastName: true } },
        referralRewards: { select: { amount: true } },
      },
    })

    const tree: ReferralTreeNode[] = []
    for (const ref of directReferrals) {
      const children = await this.getReferralChildren(ref.refereeId)
      tree.push({
        id: ref.id,
        refereeId: ref.refereeId,
        firstName: ref.referee.firstName,
        lastName: ref.referee.lastName,
        status: ref.status,
        level: ref.level,
        earnings: ref.referralRewards.reduce((s, r) => s + Number(r.amount), 0),
        createdAt: ref.createdAt,
        convertedAt: ref.convertedAt,
        children,
      })
    }

    return tree
  }

  private async getReferralChildren(userId: string): Promise<ReferralTreeNode[]> {
    const referrals = await this.prisma.referral.findMany({
      where: { referrerId: userId, level: 2 },
      include: {
        referee: { select: { id: true, firstName: true, lastName: true } },
        referralRewards: { select: { amount: true } },
      },
    })

    return referrals.map((ref) => ({
      id: ref.id,
      refereeId: ref.refereeId,
      firstName: ref.referee.firstName,
      lastName: ref.referee.lastName,
      status: ref.status,
      level: ref.level,
      earnings: ref.referralRewards.reduce((s, r) => s + Number(r.amount), 0),
      createdAt: ref.createdAt,
      convertedAt: ref.convertedAt,
      children: [],
    }))
  }

  async getReferralStats(userId: string): Promise<ReferralStats> {
    const [referrals, rewards, payouts] = await Promise.all([
      this.prisma.referral.findMany({
        where: { referrerId: userId },
        select: { id: true, status: true, createdAt: true },
      }),
      this.prisma.referralReward.findMany({
        where: { userId, type: 'COMMISSION' },
        select: { amount: true, claimedAt: true },
      }),
      this.prisma.referralPayout.findMany({
        where: { userId },
        select: { amount: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      }),
    ])

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const totalReferrals = referrals.length
    const activeReferrals = referrals.filter((r) => r.status === 'ACTIVE' || r.status === 'CONVERTED').length
    const convertedReferrals = referrals.filter((r) => r.status === 'CONVERTED').length
    const thisMonthReferrals = referrals.filter((r) => r.createdAt >= startOfMonth).length

    const totalEarnings = rewards.reduce((s, r) => s + Number(r.amount), 0)
    const paidEarnings = payouts.filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount), 0)
    const pendingEarnings = totalEarnings - paidEarnings

    const thisMonthEarnings = rewards
      .filter((r: any) => r.createdAt && r.createdAt >= startOfMonth)
      .reduce((s: number, r: any) => s + Number(r.amount), 0)

    const pendingPayout = referrals
      .filter((r) => r.status === 'CONVERTED')
      .reduce((s) => s + 1, 0)

    const conversionRate = totalReferrals > 0 ? (convertedReferrals / totalReferrals) * 100 : 0

    const leaderboardRank = await this.getRank(userId)
    const tier = await this.getCurrentTier(userId)

    return {
      totalReferrals,
      activeReferrals,
      convertedReferrals,
      totalEarnings,
      pendingEarnings,
      paidEarnings,
      pendingPayout,
      thisMonthReferrals,
      thisMonthEarnings,
      conversionRate,
      leaderboardRank,
      currentTier: tier,
    }
  }

  async getRank(userId: string): Promise<number | null> {
    const totalEarnings = await this.prisma.referralReward.aggregate({
      where: { userId, type: 'COMMISSION' },
      _sum: { amount: true },
    })
    const myAmount = totalEarnings._sum.amount || new Prisma.Decimal(0)

    const ranked = await this.prisma.$queryRawUnsafe<{ rank: bigint }[]>(
      `SELECT rank FROM (
        SELECT user_id, SUM(amount) as total,
               RANK() OVER (ORDER BY SUM(amount) DESC) as rank
        FROM referral_rewards
        WHERE type = 'COMMISSION'
        GROUP BY user_id
      ) sub WHERE user_id = $1::uuid`,
      userId,
    )

    return ranked.length > 0 ? Number(ranked[0].rank) : null
  }

  async getCurrentTier(userId: string): Promise<{ name: string; level: number; multiplier: number } | null> {
    const [referralCount, totalVolume] = await Promise.all([
      this.prisma.referral.count({ where: { referrerId: userId, status: { in: ['ACTIVE', 'CONVERTED'] } } }),
      this.prisma.referralReward.aggregate({
        where: { userId, type: 'COMMISSION' },
        _sum: { amount: true },
      }),
    ])

    const tiers = await this.prisma.referralTier.findMany({
      orderBy: { level: 'desc' },
    })

    const volume = Number(totalVolume._sum.amount || 0)
    for (const tier of tiers) {
      if (referralCount >= tier.minReferrals && volume >= Number(tier.minVolume)) {
        return { name: tier.name, level: tier.level, multiplier: Number(tier.multiplier) }
      }
    }

    if (tiers.length > 0) {
      return { name: tiers[tiers.length - 1].name, level: tiers[tiers.length - 1].level, multiplier: Number(tiers[tiers.length - 1].multiplier) }
    }

    return null
  }
}
