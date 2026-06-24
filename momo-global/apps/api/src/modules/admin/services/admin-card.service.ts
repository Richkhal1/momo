import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { CardStatus } from '@prisma/client'

@Injectable()
export class AdminCardService {
  constructor(private prisma: PrismaService) {}

  async list(query: { status?: CardStatus; userId?: string; search?: string; page?: number; limit?: number }) {
    const { status, userId, search, page = 1, limit = 20 } = query
    const where: any = { deletedAt: null }
    if (status) where.status = status
    if (userId) where.userId = userId
    if (search) where.OR = [{ lastFour: { contains: search } }, { brand: { contains: search, mode: 'insensitive' } }]
    const [data, total] = await Promise.all([
      this.prisma.virtualCard.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          provider: { select: { name: true } },
          _count: { select: { cardTransactions: true, topups: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.virtualCard.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const card = await this.prisma.virtualCard.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        provider: true,
        topups: { orderBy: { createdAt: 'desc' }, take: 10 },
        cardTransactions: { orderBy: { createdAt: 'desc' }, take: 20 },
        billingAddress: { include: { address: true } },
      },
    })
    if (!card || card.deletedAt) throw new NotFoundException('Card not found')
    return card
  }

  async freezeCard(id: string) {
    await this.prisma.virtualCard.findUniqueOrThrow({ where: { id } })
    return this.prisma.virtualCard.update({ where: { id }, data: { status: CardStatus.FROZEN, frozenAt: new Date() } })
  }

  async unfreezeCard(id: string) {
    await this.prisma.virtualCard.findUniqueOrThrow({ where: { id } })
    return this.prisma.virtualCard.update({ where: { id }, data: { status: CardStatus.ACTIVE, frozenAt: null } })
  }

  async closeCard(id: string) {
    await this.prisma.virtualCard.findUniqueOrThrow({ where: { id } })
    return this.prisma.virtualCard.update({ where: { id }, data: { status: CardStatus.CLOSED, closedAt: new Date() } })
  }

  async getStats() {
    const [byStatus, byBrand, byType] = await Promise.all([
      this.prisma.virtualCard.groupBy({ by: ['status'], _count: { id: true }, where: { deletedAt: null } }),
      this.prisma.virtualCard.groupBy({ by: ['brand'], _count: { id: true }, where: { deletedAt: null } }),
      this.prisma.virtualCard.groupBy({ by: ['cardType'], _count: { id: true }, where: { deletedAt: null } }),
    ])
    return { byStatus, byBrand, byType }
  }
}
