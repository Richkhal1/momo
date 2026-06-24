import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { FraudSeverity, FraudAction, FraudCheckType } from '@prisma/client'

@Injectable()
export class AdminFraudService {
  constructor(private prisma: PrismaService) {}

  async listFlags(query: { severity?: FraudSeverity; resolved?: boolean; page?: number; limit?: number }) {
    const { severity, resolved, page = 1, limit = 20 } = query
    const where: any = {}
    if (severity) where.severity = severity
    if (resolved === true) where.resolvedAt = { not: null }
    else if (resolved === false) where.resolvedAt = null
    const [data, total] = await Promise.all([
      this.prisma.fraudFlag.findMany({
        where,
        include: {
          transaction: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
              fraudChecks: { include: { rule: true } },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.fraudFlag.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async resolveFlag(flagId: string, resolution: string, resolvedBy: string) {
    const flag = await this.prisma.fraudFlag.findUnique({ where: { id: flagId } })
    if (!flag) throw new NotFoundException('Fraud flag not found')
    const [updated] = await Promise.all([
      this.prisma.fraudFlag.update({
        where: { id: flagId },
        data: { resolvedAt: new Date(), resolution, resolvedBy },
      }),
      this.prisma.transaction.update({
        where: { id: flag.transactionId },
        data: { fraudReviewedAt: new Date(), fraudReviewerId: resolvedBy },
      }),
    ])
    return updated
  }

  async listRules() {
    return this.prisma.fraudRule.findMany({
      include: { _count: { select: { fraudChecks: true } } },
      orderBy: { priority: 'asc' },
    })
  }

  async createRule(data: {
    name: string; description?: string; checkType: FraudCheckType; parameters: any
    action: FraudAction; priority?: number; silentMode?: boolean; cooldownSeconds?: number
  }) {
    return this.prisma.fraudRule.create({ data })
  }

  async updateRule(id: string, data: Partial<{
    name: string; description: string; checkType: FraudCheckType; parameters: any
    action: FraudAction; priority: number; isActive: boolean; silentMode: boolean; cooldownSeconds: number
  }>) {
    await this.prisma.fraudRule.findUniqueOrThrow({ where: { id } })
    return this.prisma.fraudRule.update({ where: { id }, data })
  }

  async deleteRule(id: string) {
    await this.prisma.fraudRule.findUniqueOrThrow({ where: { id } })
    return this.prisma.fraudRule.delete({ where: { id } })
  }

  async getStats() {
    const [totalFlags, unresolvedFlags, triggeredToday, rulesByType] = await Promise.all([
      this.prisma.fraudFlag.count(),
      this.prisma.fraudFlag.count({ where: { resolvedAt: null } }),
      this.prisma.fraudFlag.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
      this.prisma.fraudRule.groupBy({ by: ['checkType'], _count: { id: true }, where: { isActive: true } }),
    ])
    return { totalFlags, unresolvedFlags, triggeredToday, rulesByType }
  }
}
