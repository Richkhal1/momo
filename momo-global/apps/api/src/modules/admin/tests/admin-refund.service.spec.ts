import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException, BadRequestException } from '@nestjs/common'
import { AdminRefundService } from '../services/admin-refund.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { TransactionStatus, TransactionType } from '@prisma/client'

describe('AdminRefundService', () => {
  let service: AdminRefundService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      transaction: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      wallet: { findUnique: jest.fn(), update: jest.fn() },
      ledgerEntry: { create: jest.fn() },
      $transaction: jest.fn(),
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminRefundService, { provide: PrismaService, useValue: prisma }],
    }).compile()
    service = module.get<AdminRefundService>(AdminRefundService)
  })

  describe('list', () => {
    it('should return refund transactions', async () => {
      prisma.transaction.findMany.mockResolvedValue([{ id: 'ref-1', type: 'REFUND' }])
      prisma.transaction.count.mockResolvedValue(1)
      const result = await service.list({})
      expect(result.data).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  describe('processRefund', () => {
    it('should throw if original transaction not found', async () => {
      prisma.transaction.findUnique.mockResolvedValue(null)
      await expect(service.processRefund('tx-1', 'admin-1', 'test')).rejects.toThrow(NotFoundException)
    })

    it('should throw if original is already a refund', async () => {
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-1', type: TransactionType.REFUND })
      await expect(service.processRefund('tx-1', 'admin-1', 'test')).rejects.toThrow(BadRequestException)
    })

    it('should throw if original not successful', async () => {
      prisma.transaction.findUnique.mockResolvedValue({ id: 'tx-1', type: TransactionType.DEPOSIT, status: TransactionStatus.PENDING })
      await expect(service.processRefund('tx-1', 'admin-1', 'test')).rejects.toThrow(BadRequestException)
    })

    it('should create refund transaction', async () => {
      const original = { id: 'tx-1', userId: 'user-1', type: TransactionType.DEPOSIT, status: TransactionStatus.SUCCESS, amount: 100, currency: 'GHS', reference: 'REF-001' }
      prisma.transaction.findUnique.mockResolvedValue(original)
      prisma.$transaction.mockImplementation(async (cb: any) => {
        const tx: any = {
          transaction: {
            create: jest.fn().mockResolvedValue({ ...original, id: 'ref-new', type: 'REFUND', reference: 'REF-REF-001-1234567890' }),
            update: jest.fn().mockResolvedValue({}),
          },
        }
        return cb(tx)
      })
      const result = await service.processRefund('tx-1', 'admin-1', 'Customer request')
      expect(result).toBeDefined()
    })
  })

  describe('approveRefund', () => {
    it('should credit wallet and mark refund as success', async () => {
      const refund = {
        id: 'ref-1', type: TransactionType.REFUND, status: TransactionStatus.PENDING,
        amount: 50, userId: 'user-1', description: 'test', currency: 'GHS',
      }
      const wallet = { id: 'wallet-1', userId: 'user-1', balance: 200 }
      prisma.transaction.findUnique.mockResolvedValue(refund)
      prisma.$transaction.mockImplementation(async (cb: any) => {
        const tx: any = {
          wallet: { findUnique: jest.fn().mockResolvedValue(wallet), update: jest.fn().mockResolvedValue({}) },
          ledgerEntry: { create: jest.fn().mockResolvedValue({}) },
          transaction: { update: jest.fn().mockResolvedValue({ ...refund, status: TransactionStatus.SUCCESS }) },
        }
        return cb(tx)
      })
      const result = await service.approveRefund('ref-1')
      expect(result.status).toBe(TransactionStatus.SUCCESS)
    })
  })
})
