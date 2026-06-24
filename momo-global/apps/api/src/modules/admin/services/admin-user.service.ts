import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { KycTier } from '@prisma/client'

@Injectable()
export class AdminUserService {
  constructor(private prisma: PrismaService) {}

  async list(query: { search?: string; kycTier?: KycTier; isActive?: boolean; page?: number; limit?: number }) {
    const { search, kycTier, isActive, page = 1, limit = 20 } = query
    const where: any = { deletedAt: null }
    if (kycTier) where.kycTier = kycTier
    if (isActive !== undefined) where.isActive = isActive
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ]
    }
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: {
          wallet: { select: { balance: true, holdBalance: true, isActive: true } },
          admin: { select: { isSuperAdmin: true } },
          _count: { select: { transactions: true, virtualCards: true, supportTickets: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        wallet: true,
        virtualCards: { where: { deletedAt: null } },
        bankAccounts: true,
        momoAccounts: true,
        addresses: true,
        assignedRoles: { include: { role: true } },
        admin: true,
        _count: { select: { transactions: true, supportTickets: true, sessions: true, devices: true } },
      },
    })
    if (!user || user.deletedAt) throw new NotFoundException('User not found')
    return user
  }

  async updateUser(id: string, data: { firstName?: string; lastName?: string; isActive?: boolean; kycTier?: KycTier; isTwoFactorEnabled?: boolean }) {
    await this.prisma.user.findUniqueOrThrow({ where: { id } })
    return this.prisma.user.update({ where: { id }, data })
  }

  async suspendUser(id: string, reason?: string) {
    await this.prisma.user.findUniqueOrThrow({ where: { id } })
    return this.prisma.user.update({ where: { id }, data: { isActive: false } })
  }

  async activateUser(id: string) {
    return this.prisma.user.update({ where: { id, deletedAt: null }, data: { isActive: true } })
  }

  async verifyKyc(id: string, tier: KycTier) {
    await this.prisma.user.findUniqueOrThrow({ where: { id } })
    return this.prisma.user.update({ where: { id }, data: { kycTier: tier } })
  }

  async getActivityLog(userId: string, page = 1, limit = 20) {
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where: { userId } }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }
}
