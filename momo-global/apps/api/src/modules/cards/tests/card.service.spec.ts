import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, NotFoundException } from '@nestjs/common'
import { CardService } from '../card.service'
import { CardCryptoService } from '../services/card-crypto.service'
import { CardAuditService } from '../services/card-audit.service'
import { CardProviderRegistry } from '../providers/card-provider-registry'
import { PrismaService } from '../../../prisma/prisma.service'
import { ConfigService } from '@nestjs/config'
import { StripeIssuingProvider } from '../providers/stripe-issuing.provider'
import { MarqetaProvider } from '../providers/marqeta.provider'
import { Prisma, CardStatus } from '@prisma/client'

describe('CardService', () => {
  let service: CardService
  let prisma: any
  let crypto: CardCryptoService

  const mockWallet = {
    id: 'wallet-1',
    userId: 'user-1',
    balance: new Prisma.Decimal(1000),
    holdBalance: new Prisma.Decimal(0),
    currency: 'GHS',
    dailyLimit: new Prisma.Decimal(50000),
    monthlyLimit: new Prisma.Decimal(500000),
    dailyVolume: new Prisma.Decimal(0),
    monthlyVolume: new Prisma.Decimal(0),
    isActive: true,
    lastActivityAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockCard = {
    id: 'card-1',
    userId: 'user-1',
    providerId: 'provider-1',
    providerCardId: 'stripe_card_test123',
    lastFour: '5556',
    panCiphertext: 'encrypted',
    panKmsKeyVersion: 'v1',
    cvvCiphertext: 'encrypted',
    cvvKmsKeyVersion: 'v1',
    expiryMonth: 12,
    expiryYear: 2029,
    brand: 'Visa',
    cardType: 'REUSABLE',
    name: 'Test Card',
    currency: 'USD',
    balance: new Prisma.Decimal(500),
    spendingLimit: new Prisma.Decimal(1000),
    monthlyLimit: null,
    status: 'ACTIVE' as CardStatus,
    issuedAt: new Date(),
    expiresAt: new Date('2030-01-01'),
    frozenAt: null,
    closedAt: null,
    lastActivityAt: new Date(),
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(async () => {
    prisma = {
      wallet: { findUnique: jest.fn(), update: jest.fn() },
      user: { findUnique: jest.fn() },
      virtualCard: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      cardProvider: { findFirst: jest.fn() },
      transaction: { findUnique: jest.fn(), create: jest.fn() },
      ledgerEntry: { create: jest.fn() },
      cardTopup: { create: jest.fn() },
      cardTransaction: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
      },
      exchangeRate: { findFirst: jest.fn() },
      auditLog: { create: jest.fn() },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    }

    const configService = new ConfigService({ CARD_ENCRYPTION_KEY: 'a'.repeat(64) })
    crypto = new CardCryptoService(configService)

    const stripeProvider = new StripeIssuingProvider(configService)
    const marqetaProvider = new MarqetaProvider(configService)
    const registry = new CardProviderRegistry([stripeProvider, marqetaProvider])

    const audit = { log: jest.fn(), logPanReveal: jest.fn(), logCvvReveal: jest.fn() } as any

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CardService,
        { provide: PrismaService, useValue: prisma },
        { provide: CardCryptoService, useValue: crypto },
        { provide: CardAuditService, useValue: audit },
        { provide: CardProviderRegistry, useValue: registry },
      ],
    }).compile()

    service = module.get<CardService>(CardService)
  })

  afterEach(() => jest.clearAllMocks())

  describe('createCard', () => {
    it('should create a reusable card', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockWallet)
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', kycTier: 'VERIFIED' })
      prisma.cardProvider.findFirst.mockResolvedValue({ id: 'provider-1', name: 'STRIPE_ISSUING' })
      prisma.virtualCard.create.mockResolvedValue(mockCard)
      prisma.auditLog.create.mockResolvedValue({})

      const result = await service.createCard('user-1', {
        cardType: 'REUSABLE',
        name: 'Test Card',
        currency: 'USD',
        spendingLimit: 1000,
      } as any)

      expect(result.id).toBe('card-1')
      expect(result.maskedPan).toContain('****')
      expect(result.lastFour).toBe('5556')
      expect(result.status).toBe('ACTIVE')
    })

    it('should throw if wallet not found', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)

      await expect(service.createCard('user-1', {} as any)).rejects.toThrow(NotFoundException)
    })
  })

  describe('getCards', () => {
    it('should return all user cards', async () => {
      prisma.virtualCard.findMany.mockResolvedValue([mockCard])

      const cards = await service.getCards('user-1')

      expect(cards).toHaveLength(1)
      expect(cards[0].maskedPan).toContain('****')
      expect(cards[0].balance).toBe(500)
    })
  })

  describe('getCard', () => {
    it('should return card details', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)

      const card = await service.getCard('user-1', 'card-1')

      expect(card.id).toBe('card-1')
      expect(card.maskedPan).toContain('5556')
    })

    it('should throw if card not found', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(null)

      await expect(service.getCard('user-1', 'bad-id')).rejects.toThrow(NotFoundException)
    })
  })

  describe('getCardBalance', () => {
    it('should return card balance', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)

      const balance = await service.getCardBalance('user-1', 'card-1')

      expect(balance.balance).toBe(500)
      expect(balance.currency).toBe('USD')
    })
  })

  describe('revealPan / revealCvv', () => {
    it('should decrypt and return PAN', async () => {
      const testPan = '4000056655665556'
      const encrypted = crypto.encrypt(testPan)
      prisma.virtualCard.findFirst.mockResolvedValue({
        ...mockCard,
        panCiphertext: encrypted.ciphertext,
        panKmsKeyVersion: encrypted.kmsKeyVersion,
      })

      const result = await service.revealPan('user-1', 'card-1')

      expect(result.pan).toBe(testPan)
    })

    it('should decrypt and return CVV', async () => {
      const testCvv = '123'
      const encrypted = crypto.encrypt(testCvv)
      prisma.virtualCard.findFirst.mockResolvedValue({
        ...mockCard,
        cvvCiphertext: encrypted.ciphertext,
        cvvKmsKeyVersion: encrypted.kmsKeyVersion,
      })

      const result = await service.revealCvv('user-1', 'card-1')

      expect(result.cvv).toBe(testCvv)
    })

    it('should reject reveal for closed card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue({ ...mockCard, status: 'CLOSED' })

      await expect(service.revealPan('user-1', 'card-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('freezeCard', () => {
    it('should freeze an active card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)
      prisma.virtualCard.update.mockResolvedValue({
        ...mockCard,
        status: 'FROZEN',
        frozenAt: new Date(),
      })

      const result = await service.freezeCard('user-1', 'card-1')

      expect(result.status).toBe('FROZEN')
    })

    it('should reject freezing already frozen card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue({ ...mockCard, status: 'FROZEN' })

      await expect(service.freezeCard('user-1', 'card-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('unfreezeCard', () => {
    it('should unfreeze a frozen card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue({ ...mockCard, status: 'FROZEN', frozenAt: new Date() })
      prisma.virtualCard.update.mockResolvedValue({ ...mockCard, status: 'ACTIVE' })

      const result = await service.unfreezeCard('user-1', 'card-1')

      expect(result.status).toBe('ACTIVE')
    })

    it('should reject unfreezing non-frozen card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)

      await expect(service.unfreezeCard('user-1', 'card-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('terminateCard', () => {
    it('should terminate an active card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)
      prisma.virtualCard.update.mockResolvedValue({ ...mockCard, status: 'CLOSED', closedAt: new Date() })

      const result = await service.terminateCard('user-1', 'card-1')

      expect(result.status).toBe('CLOSED')
    })

    it('should reject terminating already closed card', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue({ ...mockCard, status: 'CLOSED' })

      await expect(service.terminateCard('user-1', 'card-1')).rejects.toThrow(BadRequestException)
    })
  })

  describe('topUpCard', () => {
    it('should reject topup with insufficient balance', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)
      prisma.wallet.findUnique.mockResolvedValue({ ...mockWallet, balance: new Prisma.Decimal(5) })

      await expect(
        service.topUpCard('user-1', 'card-1', { amount: 100 }),
      ).rejects.toThrow(BadRequestException)
    })

    it('should reject duplicate idempotency key', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)
      prisma.wallet.findUnique.mockResolvedValue(mockWallet)
      prisma.exchangeRate.findFirst.mockResolvedValue({ rate: new Prisma.Decimal(10.0) })
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-existing' })

      await expect(
        service.topUpCard('user-1', 'card-1', { amount: 100, idempotencyKey: 'dup-key' }),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('getCardTransactions', () => {
    it('should return paginated transactions', async () => {
      prisma.virtualCard.findFirst.mockResolvedValue(mockCard)
      prisma.cardTransaction.findMany.mockResolvedValue([
        {
          id: 'ct-1',
          cardId: 'card-1',
          type: 'PURCHASE',
          amount: new Prisma.Decimal(25.50),
          currency: 'USD',
          status: 'COMPLETED',
          merchant: 'Amazon',
          merchantCategory: 'E-commerce',
          providerRef: 'prov-1',
          description: 'Test purchase',
          runningBalance: new Prisma.Decimal(474.50),
          transactionDate: new Date(),
          createdAt: new Date(),
        },
      ])
      prisma.cardTransaction.count.mockResolvedValue(1)

      const result = await service.getCardTransactions('user-1', 'card-1', {})

      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
      expect(result.data[0].amount).toBe(25.5)
    })
  })
})
