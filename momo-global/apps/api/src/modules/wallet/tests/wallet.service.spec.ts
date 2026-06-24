import { Test, TestingModule } from '@nestjs/testing'
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { WalletService } from '../wallet.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { Prisma } from '@prisma/client'

describe('WalletService', () => {
  let service: WalletService
  let prisma: any

  const mockUserWallet = {
    id: 'wallet-1',
    userId: 'user-1',
    balance: new Prisma.Decimal(500.00),
    holdBalance: new Prisma.Decimal(50.00),
    currency: 'GHS',
    dailyLimit: new Prisma.Decimal(50000),
    monthlyLimit: new Prisma.Decimal(500000),
    dailyVolume: new Prisma.Decimal(1000),
    monthlyVolume: new Prisma.Decimal(5000),
    lastActivityAt: new Date(),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockSystemWallet = {
    id: 'wallet-sys',
    userId: 'user-sys',
    balance: new Prisma.Decimal(0),
    holdBalance: new Prisma.Decimal(0),
    currency: 'GHS',
    dailyLimit: new Prisma.Decimal(99999999),
    monthlyLimit: new Prisma.Decimal(99999999),
    dailyVolume: new Prisma.Decimal(0),
    monthlyVolume: new Prisma.Decimal(0),
    lastActivityAt: new Date(),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockSystemUser = {
    id: 'user-sys',
    email: 'system@momoglobal.internal',
    phone: '+233000000000',
  }

  beforeEach(async () => {
    prisma = {
      wallet: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      transaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      ledgerEntry: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      paymentRequest: {
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn((callback: any) => callback(prisma)),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WalletService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = module.get<WalletService>(WalletService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('createWallet', () => {
    it('should create a new wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)
      prisma.wallet.create.mockResolvedValue(mockUserWallet)

      const result = await service.createWallet('user-1')

      expect(result.id).toBe('wallet-1')
      expect(result.balance).toBe(500)
      expect(prisma.wallet.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: 'user-1' }),
        }),
      )
    })

    it('should return existing wallet if already created', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)

      const result = await service.createWallet('user-1')

      expect(result.id).toBe('wallet-1')
      expect(prisma.wallet.create).not.toHaveBeenCalled()
    })
  })

  describe('getBalance', () => {
    it('should return balance with available amount', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)

      const result = await service.getBalance('user-1')

      expect(result.balance).toBe(500)
      expect(result.holdBalance).toBe(50)
      expect(result.availableBalance).toBe(450)
      expect(result.dailyLimit).toBe(50000)
    })

    it('should throw for non-existent wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)

      await expect(service.getBalance('user-none')).rejects.toThrow(NotFoundException)
    })

    it('should throw for inactive wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue({ ...mockUserWallet, isActive: false })

      await expect(service.getBalance('user-1')).rejects.toThrow(ForbiddenException)
    })
  })

  describe('requestDeposit', () => {
    const depositDto = {
      amount: '100.00',
      provider: 'MTN_MOMO',
      momoMsisdn: '+233501234567',
      network: 'MTN',
    }

    it('should create a pending deposit request', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.transaction.create.mockResolvedValue({
        id: 'tx-1',
        reference: 'DEP-ABC123',
        status: 'PENDING',
        paymentRequest: { id: 'pr-1' },
      })
      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.requestDeposit('user-1', depositDto as any)

      expect(result.status).toBe('PENDING')
      expect(result.reference).toBeDefined()
    })

    it('should reject duplicate idempotency key', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-existing' })

      const dtoWithKey = { ...depositDto, idempotencyKey: 'dup-key' }
      await expect(service.requestDeposit('user-1', dtoWithKey as any)).rejects.toThrow(ConflictException)
    })

    it('should throw for inactive wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue({ ...mockUserWallet, isActive: false })

      await expect(service.requestDeposit('user-1', depositDto as any)).rejects.toThrow(ForbiddenException)
    })
  })

  describe('confirmDeposit', () => {
    const pendingTx = {
      id: 'tx-1',
      userId: 'user-1',
      type: 'DEPOSIT',
      status: 'PENDING',
      amount: new Prisma.Decimal(100),
      reference: 'DEP-TEST-001',
      description: 'Test deposit',
      paymentRequest: { id: 'pr-1' },
      ledgerEntries: [],
      metadata: null,
    }

    it('should confirm deposit and create double-entry ledger', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingTx)
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.wallet.update.mockResolvedValue(mockUserWallet)
      prisma.transaction.update.mockResolvedValue({ ...pendingTx, status: 'SUCCESS' })
      prisma.paymentRequest.update.mockResolvedValue({})
      prisma.ledgerEntry.create.mockResolvedValue({ id: 'le-1' })
      prisma.ledgerEntry.update.mockResolvedValue({})
      prisma.user.findFirst.mockResolvedValue(mockSystemUser)

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.confirmDeposit({
        reference: 'DEP-TEST-001',
        status: 'SUCCESS',
      })

      expect(result.status).toBe('SUCCESS')
      expect(prisma.ledgerEntry.create).toHaveBeenCalledTimes(2)
    })

    it('should handle failed deposit callback', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingTx)
      prisma.transaction.update.mockResolvedValue({ ...pendingTx, status: 'FAILED' })
      prisma.paymentRequest.update.mockResolvedValue({})

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.confirmDeposit({
        reference: 'DEP-TEST-001',
        status: 'FAILED',
      })

      expect(result.status).toBe('FAILED')
    })

    it('should throw for already-processed transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue({
        ...pendingTx,
        status: 'SUCCESS',
      })

      await expect(service.confirmDeposit({
        reference: 'DEP-TEST-001',
        status: 'SUCCESS',
      })).rejects.toThrow(BadRequestException)
    })

    it('should throw for non-existent transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)

      await expect(service.confirmDeposit({
        reference: 'DOES-NOT-EXIST',
        status: 'SUCCESS',
      })).rejects.toThrow(NotFoundException)
    })
  })

  describe('requestWithdrawal', () => {
    const withdrawalDto = {
      amount: '50.00',
      destinationType: 'MOMO' as const,
      momoMsisdn: '+233501234567',
      network: 'MTN',
    }

    it('should place hold and create pending withdrawal', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.transaction.create.mockResolvedValue({
        id: 'tx-wd',
        reference: 'WD-ABC123',
        status: 'PENDING',
      })
      prisma.wallet.update.mockResolvedValue(mockUserWallet)
      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.requestWithdrawal('user-1', withdrawalDto as any)

      expect(result.status).toBe('PENDING')
      expect(result.amount).toBe(50)
      expect(prisma.wallet.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            holdBalance: expect.any(Prisma.Decimal),
          }),
        }),
      )
    })

    it('should reject withdrawal exceeding available balance', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)

      await expect(service.requestWithdrawal('user-1', {
        ...withdrawalDto,
        amount: '5000.00',
      } as any)).rejects.toThrow(BadRequestException)
    })

    it('should reject withdrawal exceeding daily limit', async () => {
      prisma.wallet.findUnique.mockResolvedValue({
        ...mockUserWallet,
        dailyVolume: new Prisma.Decimal(49000),
        dailyLimit: new Prisma.Decimal(50000),
      })
      prisma.transaction.findUnique.mockResolvedValue(null)
      prisma.transaction.create.mockResolvedValue({ id: 'tx-wd' })
      prisma.wallet.update.mockResolvedValue({})

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      await expect(service.requestWithdrawal('user-1', {
        ...withdrawalDto,
        amount: '2000.00',
      } as any)).rejects.toThrow(BadRequestException)
    })
  })

  describe('confirmWithdrawal', () => {
    const pendingWdTx = {
      id: 'tx-wd',
      userId: 'user-1',
      type: 'WITHDRAWAL',
      status: 'PENDING',
      amount: new Prisma.Decimal(50),
      feeAmount: new Prisma.Decimal(2.50),
      reference: 'WD-TEST-001',
      metadata: { destinationType: 'MOMO' },
    }

    it('should confirm withdrawal and release hold', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingWdTx)
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.wallet.update.mockResolvedValue({
        ...mockUserWallet,
        balance: new Prisma.Decimal(447.50),
        holdBalance: new Prisma.Decimal(0),
      })
      prisma.transaction.update.mockResolvedValue({ ...pendingWdTx, status: 'SUCCESS' })
      prisma.ledgerEntry.create.mockResolvedValue({ id: 'le-1' })
      prisma.ledgerEntry.update.mockResolvedValue({})
      prisma.user.findFirst.mockResolvedValue(mockSystemUser)

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.confirmWithdrawal({
        reference: 'WD-TEST-001',
        status: 'SUCCESS',
      })

      expect(result.status).toBe('SUCCESS')
      // 2 ledger entries + 1 fee entry = 3
      expect(prisma.ledgerEntry.create).toHaveBeenCalledTimes(3)
    })

    it('should release hold on failed withdrawal', async () => {
      prisma.transaction.findUnique.mockResolvedValue(pendingWdTx)
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.wallet.update.mockResolvedValue(mockUserWallet)
      prisma.transaction.update.mockResolvedValue({ ...pendingWdTx, status: 'FAILED' })

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.confirmWithdrawal({
        reference: 'WD-TEST-001',
        status: 'FAILED',
        failureReason: 'Insufficient funds at provider',
      })

      expect(result.status).toBe('FAILED')
      expect(prisma.wallet.update).toHaveBeenCalled()
    })

    it('should throw for already-confirmed withdrawal', async () => {
      prisma.transaction.findUnique.mockResolvedValue({ ...pendingWdTx, status: 'SUCCESS' })

      await expect(service.confirmWithdrawal({
        reference: 'WD-TEST-001',
        status: 'SUCCESS',
      })).rejects.toThrow(BadRequestException)
    })
  })

  describe('transfer', () => {
    const fromWallet = {
      ...mockUserWallet,
      id: 'wallet-from',
      userId: 'user-from',
      balance: new Prisma.Decimal(300),
      holdBalance: new Prisma.Decimal(0),
    }
    const toWallet = {
      ...mockUserWallet,
      id: 'wallet-to',
      userId: 'user-to',
      balance: new Prisma.Decimal(100),
      holdBalance: new Prisma.Decimal(0),
    }

    it('should transfer funds between wallets', async () => {
      prisma.wallet.findUnique
        .mockResolvedValueOnce(fromWallet)
        .mockResolvedValueOnce(toWallet)

      const updatedFrom = { ...fromWallet, balance: new Prisma.Decimal(250) }
      const updatedTo = { ...toWallet, balance: new Prisma.Decimal(150) }

      prisma.wallet.update
        .mockResolvedValueOnce(updatedFrom)
        .mockResolvedValueOnce(updatedTo)

      prisma.transaction.create.mockResolvedValue({
        id: 'tx-tfr',
        reference: 'TFR-ABC123',
      })

      prisma.ledgerEntry.create
        .mockResolvedValueOnce({ id: 'le-from' })
        .mockResolvedValueOnce({ id: 'le-to' })

      prisma.ledgerEntry.update
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({})

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.transfer('user-from', {
        recipientWalletId: 'wallet-to',
        amount: '50.00',
        description: 'Payment',
      } as any)

      expect(result.status).toBe('SUCCESS')
      expect(result.amount).toBe(50)
    })

    it('should reject self-transfer', async () => {
      prisma.wallet.findUnique
        .mockResolvedValueOnce(fromWallet)
        .mockResolvedValueOnce(fromWallet)

      await expect(service.transfer('user-from', {
        recipientWalletId: 'wallet-from',
        amount: '50.00',
      } as any)).rejects.toThrow(BadRequestException)
    })

    it('should reject transfer with insufficient balance', async () => {
      prisma.wallet.findUnique
        .mockResolvedValueOnce(fromWallet)
        .mockResolvedValueOnce(toWallet)

      await expect(service.transfer('user-from', {
        recipientWalletId: 'wallet-to',
        amount: '5000.00',
      } as any)).rejects.toThrow(BadRequestException)
    })
  })

  describe('getTransactions', () => {
    it('should return paginated transactions', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.transaction.findMany.mockResolvedValue([
        {
          id: 'tx-1',
          type: 'DEPOSIT',
          status: 'SUCCESS',
          amount: new Prisma.Decimal(100),
          feeAmount: new Prisma.Decimal(0),
          currency: 'GHS',
          reference: 'DEP-001',
          description: 'Test',
          providerRef: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          metadata: null,
        },
      ])
      prisma.transaction.count.mockResolvedValue(1)

      const result = await service.getTransactions('user-1', {
        page: 1,
        limit: 20,
      })

      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
      expect(result.meta.totalPages).toBe(1)
    })

    it('should filter by type and status', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.transaction.findMany.mockResolvedValue([])
      prisma.transaction.count.mockResolvedValue(0)

      await service.getTransactions('user-1', {
        type: 'DEPOSIT',
        status: 'SUCCESS',
      })

      expect(prisma.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: 'DEPOSIT',
            status: 'SUCCESS',
          }),
        }),
      )
    })

    it('should throw for non-existent wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)

      await expect(service.getTransactions('user-none', {})).rejects.toThrow(NotFoundException)
    })
  })

  describe('reverseTransaction', () => {
    const completedTx = {
      id: 'tx-comp',
      userId: 'user-1',
      type: 'DEPOSIT',
      status: 'SUCCESS',
      amount: new Prisma.Decimal(100),
      reference: 'DEP-001',
      ledgerEntries: [
        {
          id: 'le-user',
          walletId: 'wallet-1',
          transactionId: 'tx-comp',
          entryType: 'DEBIT',
          type: 'DEPOSIT',
          amount: new Prisma.Decimal(100),
          balanceBefore: new Prisma.Decimal(400),
          balanceAfter: new Prisma.Decimal(500),
        },
        {
          id: 'le-sys',
          walletId: 'wallet-sys',
          transactionId: 'tx-comp',
          entryType: 'CREDIT',
          type: 'DEPOSIT',
          amount: new Prisma.Decimal(100),
          balanceBefore: new Prisma.Decimal(0),
          balanceAfter: new Prisma.Decimal(-100),
        },
      ],
    }

    it('should reverse a completed transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue(completedTx)
      prisma.transaction.create.mockResolvedValue({
        id: 'tx-rev',
        reference: 'REV-001',
      })
      prisma.transaction.update.mockResolvedValue({})
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.wallet.update.mockResolvedValue({})
      prisma.ledgerEntry.create.mockResolvedValue({ id: 'le-rev' })

      prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma))

      const result = await service.reverseTransaction('user-1', 'tx-comp', {
        reason: 'Customer request',
      })

      expect(result.status).toBe('SUCCESS')
      expect(result.reversalReference).toBeDefined()
    })

    it('should reject reversing another users transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue(completedTx)

      await expect(
        service.reverseTransaction('user-other', 'tx-comp', { reason: 'test' }),
      ).rejects.toThrow(ForbiddenException)
    })

    it('should reject reversing pending transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue({
        ...completedTx,
        status: 'PENDING',
      })

      await expect(
        service.reverseTransaction('user-1', 'tx-comp', { reason: 'test' }),
      ).rejects.toThrow(BadRequestException)
    })

    it('should reject already reversed transaction', async () => {
      prisma.transaction.findUnique.mockResolvedValue({
        ...completedTx,
        status: 'REVERSED',
      })

      await expect(
        service.reverseTransaction('user-1', 'tx-comp', { reason: 'test' }),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('getWalletStatement', () => {
    it('should return ledger entries', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.ledgerEntry.findMany.mockResolvedValue([
        {
          id: 'le-1',
          entryType: 'DEBIT',
          type: 'DEPOSIT',
          amount: new Prisma.Decimal(100),
          balanceBefore: new Prisma.Decimal(400),
          balanceAfter: new Prisma.Decimal(500),
          reference: 'LE:DEP-001:USER',
          description: 'Test',
          createdAt: new Date(),
        },
      ])

      const result = await service.getWalletStatement('user-1')

      expect(result.walletId).toBe('wallet-1')
      expect(result.entries).toHaveLength(1)
    })

    it('should filter by date range', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.ledgerEntry.findMany.mockResolvedValue([])

      await service.getWalletStatement('user-1', '2026-01-01', '2026-06-22')

      expect(prisma.ledgerEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: {
              gte: expect.any(Date),
              lte: expect.any(Date),
            },
          }),
        }),
      )
    })
  })

  describe('updateLimits', () => {
    it('should update wallet limits', async () => {
      prisma.wallet.findUnique.mockResolvedValue(mockUserWallet)
      prisma.wallet.update.mockResolvedValue({})

      await service.updateLimits('user-1', 100000, 500000)

      expect(prisma.wallet.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dailyLimit: new Prisma.Decimal(100000),
            monthlyLimit: new Prisma.Decimal(500000),
          }),
        }),
      )
    })

    it('should throw for non-existent wallet', async () => {
      prisma.wallet.findUnique.mockResolvedValue(null)

      await expect(service.updateLimits('user-none', 1000, 5000)).rejects.toThrow(NotFoundException)
    })
  })
})
