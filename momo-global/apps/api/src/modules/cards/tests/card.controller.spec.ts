import { Test, TestingModule } from '@nestjs/testing'
import { CardController } from '../card.controller'
import { CardService } from '../card.service'
import { CardCryptoService } from '../services/card-crypto.service'
import { CardAuditService } from '../services/card-audit.service'
import { CardProviderRegistry } from '../providers/card-provider-registry'
import { PrismaService } from '../../../prisma/prisma.service'
import { ConfigService } from '@nestjs/config'
import { StripeIssuingProvider } from '../providers/stripe-issuing.provider'
import { MarqetaProvider } from '../providers/marqeta.provider'

describe('CardController', () => {
  let controller: CardController
  let cardService: any

  const mockCardService = {
    createCard: jest.fn(),
    getCards: jest.fn(),
    getCard: jest.fn(),
    getCardBalance: jest.fn(),
    revealPan: jest.fn(),
    revealCvv: jest.fn(),
    freezeCard: jest.fn(),
    unfreezeCard: jest.fn(),
    terminateCard: jest.fn(),
    topUpCard: jest.fn(),
    getCardTransactions: jest.fn(),
  }

  const mockUser = { sub: 'user-1', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'VERIFIED' }
  const mockReq = { ip: '127.0.0.1', headers: { 'user-agent': 'test-agent' } }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CardController],
      providers: [
        { provide: CardService, useValue: mockCardService },
        { provide: PrismaService, useValue: {} },
        { provide: CardCryptoService, useValue: {} },
        { provide: CardAuditService, useValue: {} },
        { provide: CardProviderRegistry, useValue: {} },
      ],
    }).compile()

    controller = module.get<CardController>(CardController)
  })

  afterEach(() => jest.clearAllMocks())

  it('should be defined', () => {
    expect(controller).toBeDefined()
  })

  describe('POST /cards', () => {
    it('should create card', async () => {
      const dto = { cardType: 'REUSABLE', name: 'Test Card' }
      mockCardService.createCard.mockResolvedValue({ id: 'card-1', status: 'ACTIVE' })

      const result = await controller.createCard(mockUser as any, dto as any, mockReq as any)

      expect(mockCardService.createCard).toHaveBeenCalledWith('user-1', dto, '127.0.0.1', 'test-agent')
      expect(result.id).toBe('card-1')
    })
  })

  describe('GET /cards', () => {
    it('should list cards', async () => {
      mockCardService.getCards.mockResolvedValue([{ id: 'card-1' }])

      const result = await controller.getCards(mockUser as any)

      expect(mockCardService.getCards).toHaveBeenCalledWith('user-1')
      expect(result).toHaveLength(1)
    })
  })

  describe('GET /cards/balance/:id', () => {
    it('should get card balance', async () => {
      mockCardService.getCardBalance.mockResolvedValue({ balance: 500, currency: 'USD' })

      const result = await controller.getCardBalance(mockUser as any, 'card-1')

      expect(mockCardService.getCardBalance).toHaveBeenCalledWith('user-1', 'card-1')
    })
  })

  describe('POST /cards/:id/reveal-pan', () => {
    it('should reveal PAN', async () => {
      mockCardService.revealPan.mockResolvedValue({ pan: '4000056655665556' })

      const result = await controller.revealPan(mockUser as any, 'card-1', mockReq as any)

      expect(mockCardService.revealPan).toHaveBeenCalledWith('user-1', 'card-1', {
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      })
    })
  })

  describe('POST /cards/:id/freeze', () => {
    it('should freeze card', async () => {
      mockCardService.freezeCard.mockResolvedValue({ id: 'card-1', status: 'FROZEN' })

      const result = await controller.freezeCard(mockUser as any, 'card-1', mockReq as any)

      expect(result.status).toBe('FROZEN')
    })
  })

  describe('POST /cards/:id/unfreeze', () => {
    it('should unfreeze card', async () => {
      mockCardService.unfreezeCard.mockResolvedValue({ id: 'card-1', status: 'ACTIVE' })

      const result = await controller.unfreezeCard(mockUser as any, 'card-1', mockReq as any)

      expect(result.status).toBe('ACTIVE')
    })
  })

  describe('POST /cards/:id/terminate', () => {
    it('should terminate card', async () => {
      mockCardService.terminateCard.mockResolvedValue({ id: 'card-1', status: 'CLOSED', closedAt: new Date() })

      const result = await controller.terminateCard(mockUser as any, 'card-1', mockReq as any)

      expect(result.status).toBe('CLOSED')
    })
  })

  describe('POST /cards/:id/topup', () => {
    it('should top up card', async () => {
      const dto = { amount: 100 }
      mockCardService.topUpCard.mockResolvedValue({ reference: 'CT-001', status: 'SUCCESS' })

      const result = await controller.topUpCard(mockUser as any, 'card-1', dto as any, mockReq as any)

      expect(mockCardService.topUpCard).toHaveBeenCalledWith('user-1', 'card-1', dto, {
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      })
    })
  })

  describe('GET /cards/:id/transactions', () => {
    it('should get card transactions', async () => {
      mockCardService.getCardTransactions.mockResolvedValue({ data: [], meta: { total: 0 } })

      const result = await controller.getCardTransactions(mockUser as any, 'card-1', {})

      expect(mockCardService.getCardTransactions).toHaveBeenCalledWith('user-1', 'card-1', {})
    })
  })

  describe('GET /cards/:id', () => {
    it('should get single card', async () => {
      mockCardService.getCard.mockResolvedValue({ id: 'card-1', maskedPan: '**** **** **** 5556' })

      const result = await controller.getCard(mockUser as any, 'card-1')

      expect(result.id).toBe('card-1')
    })
  })
})
