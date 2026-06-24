import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { Prisma, ReferralRewardType } from '@prisma/client'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class ReferralRewardService {
  private readonly logger = new Logger(ReferralRewardService.name)

  constructor(private readonly prisma: PrismaService) {}

  async createReward(
    userId: string,
    referralId: string,
    type: ReferralRewardType,
    amount: Prisma.Decimal | number,
    description?: string,
    expiresInDays?: number,
  ) {
    const reward = await this.prisma.referralReward.create({
      data: {
        userId,
        referralId,
        type,
        amount: new Prisma.Decimal(Number(amount)),
        description: description || null,
        expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null,
      },
    })

    this.logger.log(`Referral reward created: ${reward.id} (${type}) — ${amount} for user ${userId}`)
    return reward
  }

  async claimReward(rewardId: string, userId: string) {
    const reward = await this.prisma.referralReward.findFirst({
      where: { id: rewardId, userId },
    })
    if (!reward) throw new NotFoundException('Reward not found')
    if (reward.claimedAt) throw new NotFoundException('Reward already claimed')
    if (reward.expiresAt && reward.expiresAt < new Date()) throw new NotFoundException('Reward has expired')

    const updated = await this.prisma.referralReward.update({
      where: { id: rewardId },
      data: { claimedAt: new Date() },
    })

    this.logger.log(`Reward ${rewardId} claimed by user ${userId}`)
    return updated
  }

  async getRewards(userId: string, query: { type?: ReferralRewardType; page?: number; limit?: number }) {
    const where: Prisma.ReferralRewardWhereInput = { userId }
    if (query.type) where.type = query.type

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [rewards, total] = await Promise.all([
      this.prisma.referralReward.findMany({
        where,
        include: {
          referral: {
            select: {
              referee: { select: { id: true, firstName: true, lastName: true } },
              code: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.referralReward.count({ where }),
    ])

    return {
      data: rewards.map((r) => ({
        ...r,
        amount: Number(r.amount),
      })),
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }

  async getUnclaimedRewards(userId: string): Promise<number> {
    return this.prisma.referralReward.count({
      where: { userId, claimedAt: null, AND: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] },
    })
  }

  async expireOverdueRewards(): Promise<number> {
    const result = await this.prisma.referralReward.updateMany({
      where: { expiresAt: { lte: new Date() }, claimedAt: null },
      data: { description: { set: 'EXPIRED' } },
    })

    if (result.count > 0) {
      this.logger.log(`${result.count} overdue rewards expired`)
    }

    return result.count
  }
}
