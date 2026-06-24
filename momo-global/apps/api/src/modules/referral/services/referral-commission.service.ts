import { Injectable, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../../prisma/prisma.service'
import { CommissionCalculationResult } from '../interfaces'
import { ReferralRewardService } from './referral-reward.service'
import { ReferralTrackingService } from './referral-tracking.service'

@Injectable()
export class ReferralCommissionService {
  private readonly logger = new Logger(ReferralCommissionService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly rewardService: ReferralRewardService,
    private readonly trackingService: ReferralTrackingService,
  ) {}

  async calculateCommission(
    referralId: string,
    transactionId: string,
  ): Promise<CommissionCalculationResult | null> {
    const referral = await this.prisma.referral.findUnique({
      where: { id: referralId },
      include: { referrer: { select: { id: true, kycTier: true } } },
    })
    if (!referral || referral.status !== 'CONVERTED') return null

    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
    })
    if (!transaction || transaction.status !== 'SUCCESS') return null

    const rule = await this.prisma.commissionRule.findFirst({
      where: {
        transactionType: transaction.type,
        level: referral.level,
        isActive: true,
      },
      orderBy: { priority: 'asc' },
    })
    if (!rule) return null

    const txnAmount = Number(transaction.amount)
    if (rule.minAmount && txnAmount < Number(rule.minAmount)) return null
    if (rule.maxAmount && txnAmount > Number(rule.maxAmount)) return null

    const percentageAmount = (txnAmount * Number(rule.percentage)) / 100
    const fixedAmount = rule.fixedAmount ? Number(rule.fixedAmount) : 0
    const baseAmount = percentageAmount + fixedAmount

    const tier = await this.trackingService.getCurrentTier(referral.referrerId)
    const tierMultiplier = tier ? tier.multiplier : 1

    let finalAmount = baseAmount * tierMultiplier

    if (rule.maxAmount) {
      finalAmount = Math.min(finalAmount, Number(rule.maxAmount))
    }

    finalAmount = Math.round(finalAmount * 100) / 100

    if (finalAmount <= 0) return null

    return {
      referralId: referral.id,
      referrerId: referral.referrerId,
      transactionId: transaction.id,
      baseAmount: Math.round(baseAmount * 100) / 100,
      percentageAmount: Math.round(percentageAmount * 100) / 100,
      fixedAmount: Math.round(fixedAmount * 100) / 100,
      totalAmount: Math.round(baseAmount * 100) / 100,
      tierMultiplier,
      finalAmount,
      level: referral.level,
      ruleName: rule.name,
    }
  }

  async processCommission(transactionId: string): Promise<CommissionCalculationResult[]> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { user: true },
    })
    if (!transaction || transaction.status !== 'SUCCESS') return []

    const amount = Number(transaction.amount)
    if (amount <= 0) return []

    const referrals = await this.prisma.referral.findMany({
      where: {
        refereeId: transaction.userId,
        status: 'CONVERTED',
        rewardGiven: false,
      },
      orderBy: { level: 'asc' },
    })

    if (referrals.length === 0) return []

    const results: CommissionCalculationResult[] = []

    for (const referral of referrals) {
      try {
        const commission = await this.calculateCommission(referral.id, transactionId)
        if (!commission || commission.finalAmount <= 0) continue

        const reward = await this.rewardService.createReward(
          commission.referrerId,
          referral.id,
          'COMMISSION',
          commission.finalAmount,
          `Commission (${commission.ruleName}) — ${commission.level === 1 ? 'Direct' : 'Level-2'} referral — transaction ${transactionId.slice(0, 8)}`,
          90,
        )

        if (referral.level === 1) {
          await this.prisma.referral.update({
            where: { id: referral.id },
            data: { rewardGiven: true },
          })
        }

        results.push(commission)

        this.logger.log(
          `Commission processed: ${commission.finalAmount} to user ${commission.referrerId} (${commission.ruleName}, L${commission.level}, ${commission.tierMultiplier}x tier)`,
        )
      } catch (error: any) {
        this.logger.error(
          `Failed to process commission for referral ${referral.id}: ${error.message}`,
        )
      }
    }

    return results
  }

  async getCommissionRules() {
    return this.prisma.commissionRule.findMany({
      orderBy: [{ level: 'asc' }, { priority: 'asc' }],
    })
  }

  async getActiveRules() {
    return this.prisma.commissionRule.findMany({
      where: { isActive: true },
      orderBy: [{ level: 'asc' }, { priority: 'asc' }],
    })
  }

  async createRule(data: {
    name: string
    transactionType: string
    percentage: number
    fixedAmount?: number
    maxAmount?: number
    minAmount?: number
    level?: number
    priority?: number
  }) {
    return this.prisma.commissionRule.create({
      data: {
        name: data.name,
        transactionType: data.transactionType as any,
        percentage: new Prisma.Decimal(data.percentage),
        fixedAmount: data.fixedAmount ? new Prisma.Decimal(data.fixedAmount) : null,
        maxAmount: data.maxAmount ? new Prisma.Decimal(data.maxAmount) : null,
        minAmount: data.minAmount ? new Prisma.Decimal(data.minAmount) : null,
        level: data.level || 1,
        priority: data.priority || 0,
      },
    })
  }

  async updateRule(id: string, data: Partial<{
    name: string
    transactionType: string
    percentage: number
    fixedAmount: number | null
    maxAmount: number | null
    minAmount: number | null
    level: number
    isActive: boolean
    priority: number
  }>) {
    const updateData: any = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.transactionType !== undefined) updateData.transactionType = data.transactionType
    if (data.percentage !== undefined) updateData.percentage = new Prisma.Decimal(data.percentage)
    if (data.fixedAmount !== undefined) updateData.fixedAmount = data.fixedAmount !== null ? new Prisma.Decimal(data.fixedAmount) : null
    if (data.maxAmount !== undefined) updateData.maxAmount = data.maxAmount !== null ? new Prisma.Decimal(data.maxAmount) : null
    if (data.minAmount !== undefined) updateData.minAmount = data.minAmount !== null ? new Prisma.Decimal(data.minAmount) : null
    if (data.level !== undefined) updateData.level = data.level
    if (data.isActive !== undefined) updateData.isActive = data.isActive
    if (data.priority !== undefined) updateData.priority = data.priority

    return this.prisma.commissionRule.update({ where: { id }, data: updateData })
  }

  async deleteRule(id: string) {
    return this.prisma.commissionRule.delete({ where: { id } })
  }

  async getReferralCommissions(referralId: string) {
    const rewards = await this.prisma.referralReward.findMany({
      where: { referralId },
      orderBy: { createdAt: 'desc' },
    })
    return rewards.map((r) => ({ ...r, amount: Number(r.amount) }))
  }
}
