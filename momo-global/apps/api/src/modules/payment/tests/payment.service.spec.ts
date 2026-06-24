import { Test, TestingModule } from '@nestjs/testing'
import { PaymentService } from '../payment.service'
import { ProviderRegistry } from '../providers/provider-registry'
import { PrismaService } from '../../../prisma/prisma.service'
import { PaymentProvider, CreatePaymentRequest, PaymentResponse, PaymentStatus, WebhookResult } from '../interfaces'

class MockMtnProvider implements PaymentProvider {
  readonly providerName = 'MTN MoMo'
  readonly providerSlug = 'MTN_MOMO'
  createPayment = jest.fn()
  verifyPayment = jest.fn()
  refundPayment = jest.fn()
  checkStatus = jest.fn()
  handleWebhook = jest.fn()
}

describe('PaymentService', () => {
  let service: PaymentService
  let prisma: any
  let mockMtn: MockMtnProvider
  let registry: ProviderRegistry

  const user = { id: 'user-1' }
  const wallet = {
    id: 'wallet-1',
    userId: 'user-1',
    balance: { toString: () => '500.00' },
    holdBalance: { toString: () => '0' },
  }

  beforeEach(async () => {
    mockMtn = new MockMtnProvider()

    prisma = {
      transaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      paymentRequest: {
        create: jest.fn(),
        update: jest.fn(),
      },
      wallet: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      ledgerEntry: {
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    }

    registry = new ProviderRegistry(
      mockMtn as any,
      {} as any,
      {} as any,
    )

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: PrismaService, useValue: prisma },
        { provide: ProviderRegistry, useValue: registry },
      ],
    }).compile()

    service = module.get<PaymentService>(PaymentService)
  })

  afterEach(() => jest.clearAllMocks())

  describe('initiatePayment', () => {
    const dto = {
      provider: 'MTN_MOMO',
      amount: 50,
      phone: '+233501234567',
      network: 'MTN',
      description: 'Test payment',
    }

    it('should initiate payment successfully', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.user.findFirst.mockResolvedValue(user)
      prisma.wallet.findUnique.mockResolvedValue(wallet)
      prisma.transaction.create.mockResolvedValue({ id: 'tx-1', reference: 'MTN-ABC123', providerRef: 'pr-1' })
      prisma.paymentRequest.create.mockResolvedValue({ id: 'pr-1' })
      mockMtn.createPayment.mockResolvedValue({
        success: true,
        transactionId: 'pr-1',
        providerRef: 'pr-1',
        status: 'PENDING',
        message: 'Payment initiated',
      })

      const result = await service.initiatePayment(dto)

      expect(result.success).toBe(true)
      expect(result.status).toBe('PENDING')
      expect(result.reference).toBeDefined()
      expect(mockMtn.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 50,
          phone: '+233501234567',
          reference: expect.any(String),
        }),
      )
    })

    it('should reject duplicate idempotency key', async () => {
      prisma.transaction.findUnique.mockResolvedValue({
        reference: 'dup-key',
        status: 'SUCCESS',
        providerRef: 'pr-old',
      })

      const result = await service.initiatePayment({
        ...dto,
        idempotencyKey: 'dup-key',
      })

      expect(result.success).toBe(true)
      expect(result.reference).toBe('dup-key')
      expect(mockMtn.createPayment).not.toHaveBeenCalled()
    })

    it('should return failed if user not found', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.user.findFirst.mockResolvedValue(null)

      const result = await service.initiatePayment(dto)

      expect(result.success).toBe(false)
      expect(result.status).toBe('FAILED')
    })

    it('should return failed if provider rejects', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.user.findFirst.mockResolvedValue(user)
      prisma.wallet.findUnique.mockResolvedValue(wallet)
      mockMtn.createPayment.mockResolvedValue({
        success: false,
        transactionId: '',
        providerRef: '',
        status: 'FAILED',
        message: 'Insufficient balance',
      })

      const result = await service.initiatePayment(dto)

      expect(result.success).toBe(false)
      expect(result.status).toBe('FAILED')
      expect(prisma.transaction.create).not.toHaveBeenCalled()
    })

    it('should throw for unsupported provider', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.user.findFirst.mockResolvedValue(user)
      prisma.wallet.findUnique.mockResolvedValue(wallet)

      await expect(
        service.initiatePayment({ ...dto, provider: 'UNKNOWN' }),
      ).rejects.toThrow()
    })
  })

  describe('handleWebhook', () => {
    const pendingTx = {
      id: 'tx-1',
      userId: 'user-1',
      reference: 'MTN-ABC',
      amount: { toString: () => '50.00' },
      status: 'PENDING',
      providerRef: 'pr-1',
      paymentRequest: { id: 'pr-1' },
    }

    it('should confirm successful payment via webhook', async () => {
      mockMtn.handleWebhook.mockResolvedValue({
        event: 'payment.completed',
        providerRef: 'pr-1',
        transactionId: 'MTN-ABC',
        status: 'SUCCESS',
        raw: { amount: '50.00' },
      })
      prisma.transaction.findFirst.mockResolvedValue(pendingTx)
      prisma.wallet.findUnique.mockResolvedValue(wallet)
      prisma.wallet.update.mockResolvedValue({ ...wallet, balance: { toString: () => '550.00' } })
      prisma.transaction.update.mockResolvedValue({})
      prisma.paymentRequest.update.mockResolvedValue({})
      prisma.ledgerEntry.create.mockResolvedValue({ id: 'le-1' })
      prisma.ledgerEntry.update.mockResolvedValue({})
      prisma.user.findFirst.mockResolvedValue(user)

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.handleWebhook('MTN_MOMO', { amount: '50.00' }, {})

      expect(result.status).toBe('SUCCESS')
      expect(result.reference).toBe('MTN-ABC')
    })

    it('should ignore webhook for already-completed transaction', async () => {
      mockMtn.handleWebhook.mockResolvedValue({
        event: 'payment.completed',
        providerRef: 'pr-1',
        transactionId: 'MTN-ABC',
        status: 'SUCCESS',
        raw: {},
      })
      prisma.transaction.findFirst.mockResolvedValue({
        ...pendingTx,
        status: 'SUCCESS',
      })

      const result = await service.handleWebhook('MTN_MOMO', {}, {})

      expect(result.status).toBe('SUCCESS')
    })

    it('should handle webhook for failed payment', async () => {
      mockMtn.handleWebhook.mockResolvedValue({
        event: 'payment.failed',
        providerRef: 'pr-1',
        transactionId: 'MTN-ABC',
        status: 'FAILED',
        raw: { reason: 'Insufficient funds' },
      })
      prisma.transaction.findFirst.mockResolvedValue(pendingTx)
      prisma.transaction.update.mockResolvedValue({})
      prisma.paymentRequest.update.mockResolvedValue({})

      const result = await service.handleWebhook('MTN_MOMO', { reason: 'Insufficient funds' }, {})

      expect(result.status).toBe('FAILED')
    })
  })

  describe('checkStatus', () => {
    const pendingTx = {
      reference: 'MTN-ABC',
      status: 'PENDING',
      providerRef: 'pr-1',
      amount: { toString: () => '50.00' },
      paymentRequest: { id: 'pr-1', provider: 'MTN_MOMO' },
      metadata: { provider: 'MTN_MOMO' },
    }

    it('should return local status for non-pending transactions', async () => {
      prisma.transaction.findUnique.mockResolvedValue({
        ...pendingTx,
        status: 'SUCCESS',
      })

      const result = await service.checkStatus('MTN-ABC')

      expect(result.status).toBe('SUCCESS')
    })

    it('should query provider for pending transactions', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingTx)
      mockMtn.checkStatus.mockResolvedValue({
        status: 'SUCCESS',
        providerRef: 'pr-1',
        amount: 50,
      })

      const result = await service.checkStatus('MTN-ABC')

      expect(result.status).toBe('SUCCESS')
      expect(mockMtn.checkStatus).toHaveBeenCalledWith('MTN-ABC')
    })

    it('should return PENDING if provider check fails', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingTx)
      mockMtn.checkStatus.mockRejectedValue(new Error('Network error'))

      const result = await service.checkStatus('MTN-ABC')

      expect(result.status).toBe('PENDING')
    })

    it('should return NOT_FOUND for unknown reference', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)

      const result = await service.checkStatus('UNKNOWN')

      expect(result.status).toBe('NOT_FOUND')
    })
  })

  describe('refundPayment', () => {
    it('should delegate refund to provider', async () => {
      mockMtn.refundPayment.mockResolvedValue({
        success: true,
        refundId: 'ref-1',
        amount: 50,
        status: 'PENDING',
        message: 'Refund initiated',
      })

      const result = await service.refundPayment('MTN_MOMO', 'tx-1', 50)

      expect(result.success).toBe(true)
      expect(mockMtn.refundPayment).toHaveBeenCalledWith('tx-1', 50)
    })
  })

  describe('verifyPayment', () => {
    it('should delegate verification to provider', async () => {
      mockMtn.verifyPayment.mockResolvedValue({
        status: 'SUCCESS',
        providerRef: 'pr-1',
        amount: 50,
      })

      const result = await service.verifyPayment('MTN_MOMO', 'pr-1')

      expect(result.status).toBe('SUCCESS')
      expect(mockMtn.verifyPayment).toHaveBeenCalledWith('pr-1')
    })
  })

  describe('getProviderList', () => {
    it('should return all providers', async () => {
      const providers = await service.getProviderList()

      expect(providers).toHaveLength(1)
      expect(providers[0].slug).toBe('MTN_MOMO')
    })
  })
})
