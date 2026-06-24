import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class CardService {
  constructor(private readonly prisma: PrismaService) {}

  async createCard(
    userId: string,
    cardType: 'SINGLE_USE' | 'RELOADABLE',
    label: string,
    initialUsd: number,
  ) {
    const last4 = Math.floor(1000 + Math.random() * 9000).toString()
    const now = new Date()
    const expiryMonth = now.getMonth() + 1
    const expiryYear = now.getFullYear() + 3

    const provider = await this.prisma.cardProvider.upsert({
      where: { name: 'STRIPE_ISSUING' },
      update: {},
      create: { name: 'STRIPE_ISSUING', config: {} },
    })

    const card = await this.prisma.virtualCard.create({
      data: {
        userId,
        providerId: provider.id,
        providerCardId: `CARD_${Date.now()}`,
        lastFour: last4,
        panCiphertext: last4,
        panKmsKeyVersion: 'dev',
        cvvCiphertext: '123',
        cvvKmsKeyVersion: 'dev',
        expiryMonth,
        expiryYear,
        brand: 'VISA',
        cardType: cardType === 'RELOADABLE' ? 'REUSABLE' : 'SINGLE_USE',
        name: label || 'My Card',
        currency: 'USD',
        balance: new Prisma.Decimal(initialUsd),
        expiresAt: new Date(expiryYear, expiryMonth - 1, 1),
      },
    })

    return card
  }
}
