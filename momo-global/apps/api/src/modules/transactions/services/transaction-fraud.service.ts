import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { RedisService } from '../../../redis/redis.service'
import { FraudCheckResult, FraudCheckItem } from '../interfaces/transaction-queue.interface'
import { FraudCheckType, FraudAction } from '@prisma/client'

@Injectable()
export class TransactionFraudService {
  private readonly logger = new Logger(TransactionFraudService.name)
  private readonly velocityWindowSeconds: number
  private readonly maxAttemptsPerWindow: number

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    this.velocityWindowSeconds = this.config.get<number>('fraud.velocityWindowSeconds', 300)
    this.maxAttemptsPerWindow = this.config.get<number>('fraud.maxAttemptsPerWindow', 5)
  }

  async evaluate(
    userId: string,
    transactionId: string,
    type: string,
    amount: number,
    currency: string,
    context: { sourceIp?: string; deviceId?: string; userAgent?: string },
    walletBalance: number,
  ): Promise<FraudCheckResult> {
    const checks: FraudCheckItem[] = []
    let totalScore = 0
    let overallAction: FraudAction = FraudAction.ALLOW
    let overallReason: string | undefined

    const rules = await this.prisma.fraudRule.findMany({
      where: { isActive: true },
      orderBy: { priority: 'asc' },
      select: {
        id: true,
        name: true,
        checkType: true,
        parameters: true,
        action: true,
        silentMode: true,
        cooldownSeconds: true,
      },
    })

    for (const rule of rules) {
      const result = await this.evaluateRule(rule, userId, type, amount, currency, context, walletBalance)
      checks.push(result)

      if (!result.passed && !rule.silentMode) {
        totalScore += result.score
        if (result.action !== FraudAction.ALLOW && this.compareAction(result.action, overallAction)) {
          overallAction = result.action
          overallReason = result.reason
        }
      }
    }

    const velocityItem = await this.checkVelocity(userId, type)
    checks.push(velocityItem)
    if (!velocityItem.passed) {
      totalScore += velocityItem.score
      if (this.compareAction(velocityItem.action, overallAction)) {
        overallAction = velocityItem.action
        overallReason = velocityItem.reason
      }
    }

    if (overallAction === FraudAction.ALLOW && totalScore > 50) {
      overallAction = FraudAction.FLAG
      overallReason = `Cumulative fraud score ${totalScore} exceeds threshold`
    }

    await this.prisma.fraudCheck.create({
      data: {
        transactionId,
        checkType: FraudCheckType.BEHAVIORAL_ANOMALY,
        score: totalScore,
        action: overallAction,
        reason: overallReason,
        details: {
          totalScore,
          checkCount: checks.length,
          failedChecks: checks.filter((c) => !c.passed).length,
        },
      },
    })

    if (overallAction === FraudAction.BLOCK || overallAction === FraudAction.FLAG) {
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          fraudScore: totalScore,
          fraudAction: overallAction,
        },
      })

      if (overallAction === FraudAction.FLAG) {
        await this.prisma.fraudFlag.create({
          data: {
            transactionId,
            flagReason: overallReason || 'Flagged by fraud detection',
            severity: totalScore > 75 ? 'HIGH' : totalScore > 50 ? 'MEDIUM' : 'LOW',
          },
        })
      }
    }

    return {
      passed: overallAction === FraudAction.ALLOW,
      score: totalScore,
      action: overallAction,
      checks,
      overallReason,
    }
  }

  private async evaluateRule(
    rule: any,
    userId: string,
    type: string,
    amount: number,
    currency: string,
    context: { sourceIp?: string; deviceId?: string },
    walletBalance: number,
  ): Promise<FraudCheckItem> {
    switch (rule.checkType) {
      case 'VELOCITY':
        return this.checkVelocity(userId, type)
      case 'AMOUNT_THRESHOLD':
        return this.checkAmountThreshold(rule, amount, walletBalance)
      case 'NEW_DEVICE':
        return this.checkNewDevice(rule, userId, context.deviceId)
      case 'WEEKEND_OFF_HOURS':
        return this.checkTimeAnomaly(rule)
      default:
        return {
          ruleId: rule.id,
          ruleName: rule.name,
          checkType: rule.checkType,
          passed: true,
          score: 0,
          action: FraudAction.ALLOW,
        }
    }
  }

  private async checkVelocity(
    userId: string,
    type: string,
  ): Promise<FraudCheckItem> {
    const key = `f:v:${userId}:${type}:${Math.floor(Date.now() / 1000 / this.velocityWindowSeconds)}`
    const count = await this.redis.incr(key)
    await this.redis.expire(key, this.velocityWindowSeconds)

    if (count > this.maxAttemptsPerWindow) {
      return {
        ruleId: 'velocity-internal',
        ruleName: 'Transaction Velocity Check',
        checkType: FraudCheckType.VELOCITY,
        passed: false,
        score: 60,
        action: FraudAction.BLOCK,
        reason: `Rate limit exceeded: ${count}/${this.maxAttemptsPerWindow} in ${this.velocityWindowSeconds}s`,
        details: { count, limit: this.maxAttemptsPerWindow, window: this.velocityWindowSeconds },
      }
    }

    return {
      ruleId: 'velocity-internal',
      ruleName: 'Transaction Velocity Check',
      checkType: FraudCheckType.VELOCITY,
      passed: true,
      score: 0,
      action: FraudAction.ALLOW,
    }
  }

  private checkAmountThreshold(
    rule: any,
    amount: number,
    walletBalance: number,
  ): FraudCheckItem {
    const maxAmount = (rule.parameters as any).maxAmount ?? 10000
    const maxPercentOfBalance = (rule.parameters as any).maxPercentOfBalance ?? 80

    if (amount > maxAmount) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.AMOUNT_THRESHOLD,
        passed: false,
        score: 40,
        action: rule.action || FraudAction.FLAG,
        reason: `Amount ${amount} exceeds threshold ${maxAmount}`,
        details: { amount, maxAmount },
      }
    }

    if (walletBalance > 0 && (amount / walletBalance) * 100 > maxPercentOfBalance) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.AMOUNT_THRESHOLD,
        passed: false,
        score: 30,
        action: FraudAction.FLAG,
        reason: `Amount ${amount} is ${((amount / walletBalance) * 100).toFixed(0)}% of balance`,
        details: { amount, walletBalance, percentOfBalance: (amount / walletBalance) * 100 },
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      checkType: FraudCheckType.AMOUNT_THRESHOLD,
      passed: true,
      score: 0,
      action: FraudAction.ALLOW,
    }
  }

  private async checkNewDevice(
    rule: any,
    userId: string,
    deviceId?: string,
  ): Promise<FraudCheckItem> {
    if (!deviceId) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.NEW_DEVICE,
        passed: true,
        score: 0,
        action: FraudAction.ALLOW,
      }
    }

    const device = await this.prisma.device.findFirst({
      where: { userId, deviceId },
      select: { isTrusted: true },
    })

    if (!device) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.NEW_DEVICE,
        passed: false,
        score: 35,
        action: rule.action as FraudAction || FraudAction.REQUIRE_OTP,
        reason: `Unrecognized device: ${deviceId}`,
        details: { deviceId },
      }
    }

    if (!device.isTrusted) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.NEW_DEVICE,
        passed: false,
        score: 15,
        action: FraudAction.REQUIRE_OTP,
        reason: 'Device not trusted',
        details: { deviceId },
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      checkType: FraudCheckType.NEW_DEVICE,
      passed: true,
      score: 0,
      action: FraudAction.ALLOW,
    }
  }

  private checkTimeAnomaly(rule: any): FraudCheckItem {
    const now = new Date()
    const hour = now.getHours()
    const day = now.getDay()
    const isWeekend = day === 0 || day === 6
    const isOffHours = hour < 6 || hour > 23

    if (isWeekend || isOffHours) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        checkType: FraudCheckType.WEEKEND_OFF_HOURS,
        passed: false,
        score: 10,
        action: rule.action || FraudAction.FLAG,
        reason: isWeekend ? 'Transaction on weekend' : `Transaction during off-hours (${hour}:00)`,
        details: { hour, day, isWeekend, isOffHours },
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      checkType: FraudCheckType.WEEKEND_OFF_HOURS,
      passed: true,
      score: 0,
      action: FraudAction.ALLOW,
    }
  }

  private compareAction(a: FraudAction, b: FraudAction): boolean {
    const order = [FraudAction.ALLOW, FraudAction.FLAG, FraudAction.REQUIRE_OTP, FraudAction.REQUIRE_2FA, FraudAction.BLOCK]
    return order.indexOf(a) > order.indexOf(b)
  }
}
