import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class CardExpirationService implements OnModuleInit {
  private readonly logger = new Logger(CardExpirationService.name)

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    const now = new Date()
    const midnight = new Date(now)
    midnight.setDate(midnight.getDate() + 1)
    midnight.setHours(0, 0, 0, 0)
    const msUntilMidnight = midnight.getTime() - now.getTime()
    setTimeout(() => {
      this.dailyExpirationCheck()
      setInterval(() => this.dailyExpirationCheck(), 24 * 60 * 60 * 1000)
    }, msUntilMidnight)
    this.logger.log('Daily card expiration check scheduled at midnight')
  }

  async getExpiringCards(daysAhead: number = 7): Promise<any[]> {
    const now = new Date()
    const threshold = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000)

    const cards = await this.prisma.virtualCard.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: {
          lte: threshold,
          gte: now,
        },
      },
      include: {
        user: {
          select: { id: true, email: true, phone: true, firstName: true, lastName: true },
        },
      },
    })

    return cards
  }

  async handleExpiredCards(): Promise<number> {
    const now = new Date()

    const result = await this.prisma.virtualCard.updateMany({
      where: {
        status: { in: ['ACTIVE', 'FROZEN'] },
        expiresAt: { lte: now },
      },
      data: {
        status: 'EXPIRED',
        closedAt: now,
      },
    })

    if (result.count > 0) {
      this.logger.log(`Auto-expired ${result.count} cards`)
    }

    return result.count
  }

  async dailyExpirationCheck(): Promise<void> {
    this.logger.log('Running daily card expiration check')

    const expiring = await this.getExpiringCards(7)
    for (const card of expiring) {
      this.logger.warn(
        `Card ${card.id} (${card.lastFour}) expiring ${card.expiresAt.toISOString().split('T')[0]}`,
      )
    }

    const expired = await this.handleExpiredCards()
    if (expired > 0 || expiring.length > 0) {
      this.logger.log(`Expiring: ${expiring.length}, Expired today: ${expired}`)
    }
  }
}
