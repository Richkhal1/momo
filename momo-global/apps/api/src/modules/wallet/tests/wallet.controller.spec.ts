import { Test, TestingModule } from '@nestjs/testing'
import { WalletController } from '../wallet.controller'
import { WalletService } from '../wallet.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('WalletController', () => {
  let controller: WalletController
  let walletService: any

  const mockWalletService = {
    createWallet: jest.fn(),
    getBalance: jest.fn(),
    requestDeposit: jest.fn(),
    confirmDeposit: jest.fn(),
    requestWithdrawal: jest.fn(),
    confirmWithdrawal: jest.fn(),
    transfer: jest.fn(),
    getTransactions: jest.fn(),
    getTransactionById: jest.fn(),
    reverseTransaction: jest.fn(),
    getWalletStatement: jest.fn(),
    updateLimits: jest.fn(),
  }

  const mockUser = { sub: 'user-1', email: 'test@example.com', phone: '+233501234567', roles: [], kycTier: 'VERIFIED' }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WalletController],
      providers: [
        { provide: WalletService, useValue: mockWalletService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile()

    controller = module.get<WalletController>(WalletController)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should be defined', () => {
    expect(controller).toBeDefined()
  })

  describe('POST /wallet/create', () => {
    it('should create wallet', async () => {
      mockWalletService.createWallet.mockResolvedValue({ id: 'wallet-1', balance: 0, currency: 'GHS' })

      const result = await controller.createWallet(mockUser as any)

      expect(mockWalletService.createWallet).toHaveBeenCalledWith('user-1')
      expect(result.id).toBe('wallet-1')
    })
  })

  describe('GET /wallet/balance', () => {
    it('should return balance', async () => {
      mockWalletService.getBalance.mockResolvedValue({
        balance: 500,
        holdBalance: 50,
        availableBalance: 450,
        currency: 'GHS',
      })

      const result = await controller.getBalance(mockUser as any)

      expect(mockWalletService.getBalance).toHaveBeenCalledWith('user-1')
      expect(result.availableBalance).toBe(450)
    })
  })

  describe('POST /wallet/deposits', () => {
    it('should request deposit', async () => {
      const dto = { amount: '100.00', provider: 'MTN_MOMO' }
      mockWalletService.requestDeposit.mockResolvedValue({ reference: 'DEP-001', status: 'PENDING' })

      const result = await controller.requestDeposit(mockUser as any, dto as any)

      expect(mockWalletService.requestDeposit).toHaveBeenCalledWith('user-1', dto)
      expect(result.status).toBe('PENDING')
    })
  })

  describe('POST /wallet/deposits/confirm', () => {
    it('should confirm deposit from provider', async () => {
      const dto = { reference: 'DEP-001', status: 'SUCCESS' as const }
      mockWalletService.confirmDeposit.mockResolvedValue({ reference: 'DEP-001', status: 'SUCCESS' })

      const result = await controller.confirmDeposit(dto)

      expect(mockWalletService.confirmDeposit).toHaveBeenCalledWith(dto)
      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('POST /wallet/withdrawals', () => {
    it('should request withdrawal', async () => {
      const dto = { amount: '50.00', destinationType: 'MOMO' as const }
      mockWalletService.requestWithdrawal.mockResolvedValue({ reference: 'WD-001', status: 'PENDING', estimatedFee: 2.5 })

      const result = await controller.requestWithdrawal(mockUser as any, dto as any)

      expect(mockWalletService.requestWithdrawal).toHaveBeenCalledWith('user-1', dto)
      expect(result.estimatedFee).toBe(2.5)
    })
  })

  describe('POST /wallet/withdrawals/confirm', () => {
    it('should confirm withdrawal from provider', async () => {
      const dto = { reference: 'WD-001', status: 'SUCCESS' as const }
      mockWalletService.confirmWithdrawal.mockResolvedValue({ reference: 'WD-001', status: 'SUCCESS' })

      const result = await controller.confirmWithdrawal(dto)

      expect(mockWalletService.confirmWithdrawal).toHaveBeenCalledWith(dto)
    })
  })

  describe('POST /wallet/transfers', () => {
    it('should transfer funds', async () => {
      const dto = { recipientWalletId: 'wallet-2', amount: '25.00' }
      mockWalletService.transfer.mockResolvedValue({ reference: 'TFR-001', amount: 25, status: 'SUCCESS' })

      const result = await controller.transfer(mockUser as any, dto as any)

      expect(mockWalletService.transfer).toHaveBeenCalledWith('user-1', dto)
      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('GET /wallet/transactions', () => {
    it('should return paginated transactions', async () => {
      mockWalletService.getTransactions.mockResolvedValue({
        data: [{ id: 'tx-1', amount: 100 }],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      })

      const result = await controller.getTransactions(mockUser as any, { page: 1, limit: 20 })

      expect(mockWalletService.getTransactions).toHaveBeenCalledWith('user-1', { page: 1, limit: 20 })
      expect(result.meta.total).toBe(1)
    })
  })

  describe('GET /wallet/transactions/:id', () => {
    it('should return single transaction', async () => {
      mockWalletService.getTransactionById.mockResolvedValue({ id: 'tx-1', amount: 100, ledgerEntries: [] })

      const result = await controller.getTransaction(mockUser as any, 'tx-1')

      expect(mockWalletService.getTransactionById).toHaveBeenCalledWith('user-1', 'tx-1')
    })
  })

  describe('POST /wallet/transactions/:id/reverse', () => {
    it('should reverse transaction', async () => {
      const dto = { reason: 'Customer request' }
      mockWalletService.reverseTransaction.mockResolvedValue({ reversalReference: 'REV-001', status: 'SUCCESS' })

      const result = await controller.reverseTransaction(mockUser as any, 'tx-1', dto)

      expect(mockWalletService.reverseTransaction).toHaveBeenCalledWith('user-1', 'tx-1', dto)
      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('GET /wallet/statement', () => {
    it('should return wallet statement', async () => {
      mockWalletService.getWalletStatement.mockResolvedValue({
        walletId: 'wallet-1',
        currentBalance: 500,
        entries: [],
      })

      const result = await controller.getStatement(mockUser as any, '2026-01-01', '2026-06-22')

      expect(mockWalletService.getWalletStatement).toHaveBeenCalledWith('user-1', '2026-01-01', '2026-06-22')
      expect(result.currentBalance).toBe(500)
    })
  })

  describe('PUT /wallet/limits', () => {
    it('should update limits', async () => {
      mockWalletService.updateLimits.mockResolvedValue(undefined)

      await controller.updateLimits(mockUser as any, { dailyLimit: 100000, monthlyLimit: 500000 })

      expect(mockWalletService.updateLimits).toHaveBeenCalledWith('user-1', 100000, 500000)
    })
  })
})
