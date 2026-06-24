import { TransactionRetryService } from '../services/transaction-retry.service'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'

describe('TransactionRetryService', () => {
  let service: TransactionRetryService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      transaction: { update: jest.fn() },
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionRetryService,
        { provide: PrismaService, useValue: prisma },
        { provide: ConfigService, useValue: new ConfigService({ 'transaction.maxRetryAttempts': 5 }) },
      ],
    }).compile()

    service = module.get<TransactionRetryService>(TransactionRetryService)
  })

  describe('shouldRetry', () => {
    it('should retry for attempt under max', () => {
      expect(service.shouldRetry(2)).toBe(true)
    })

    it('should not retry at max attempts', () => {
      expect(service.shouldRetry(5)).toBe(false)
    })

    it('should not retry for insufficient balance', () => {
      expect(service.shouldRetry(1, 'Insufficient balance')).toBe(false)
    })

    it('should not retry for duplicate reference', () => {
      expect(service.shouldRetry(1, 'Duplicate reference')).toBe(false)
    })

    it('should retry for network errors', () => {
      expect(service.shouldRetry(1, 'Connection refused')).toBe(true)
    })

    it('should retry for timeout errors', () => {
      expect(service.shouldRetry(1, 'Provider timeout')).toBe(true)
    })
  })

  describe('calculateDelay', () => {
    it('should return 0 for first attempt', () => {
      expect(service.calculateDelay(0)).toBe(0)
    })

    it('should return 30s for second attempt', () => {
      expect(service.calculateDelay(1)).toBe(30000)
    })

    it('should return 2min for third attempt', () => {
      expect(service.calculateDelay(2)).toBe(120000)
    })

    it('should return 1h for attempt beyond schedule', () => {
      expect(service.calculateDelay(10)).toBe(3600000)
    })
  })

  describe('moveToDeadQueue', () => {
    it('should mark transaction as failed and dead', async () => {
      prisma.transaction.update.mockResolvedValue({})

      await service.moveToDeadQueue('tx-1', 'Fatal error')

      expect(prisma.transaction.update).toHaveBeenCalledWith({
        where: { id: 'tx-1' },
        data: {
          status: 'FAILED',
          queueStatus: 'DEAD',
          queueLastError: 'Fatal error',
        },
      })
    })
  })
})
