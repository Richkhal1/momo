import { TransactionFraudService } from '../services/transaction-fraud.service'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { RedisService } from '../../../redis/redis.service'
import { FraudAction, FraudCheckType } from '@prisma/client'

describe('TransactionFraudService', () => {
  let service: TransactionFraudService
  let prisma: any
  let redis: any

  beforeEach(async () => {
    prisma = {
      fraudRule: { findMany: jest.fn() },
      fraudCheck: { create: jest.fn() },
      fraudFlag: { create: jest.fn() },
      transaction: { update: jest.fn() },
      device: { findFirst: jest.fn() },
    }

    redis = {
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionFraudService,
        { provide: PrismaService, useValue: prisma },
        { provide: RedisService, useValue: redis },
        { provide: ConfigService, useValue: new ConfigService({
          'fraud.velocityWindowSeconds': 300,
          'fraud.maxAttemptsPerWindow': 5,
        })},
      ],
    }).compile()

    service = module.get<TransactionFraudService>(TransactionFraudService)
  })

  describe('evaluate', () => {
    it('should pass clean transaction', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([])

      const result = await service.evaluate('user-1', 'tx-1', 'DEPOSIT', 100, 'GHS', {}, 1000)

      expect(result.passed).toBe(true)
      expect(result.score).toBe(0)
      expect(result.action).toBe(FraudAction.ALLOW)
    })

    it('should block high velocity', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([])
      redis.incr.mockResolvedValue(10)

      const result = await service.evaluate('user-1', 'tx-1', 'DEPOSIT', 100, 'GHS', {}, 1000)

      expect(result.passed).toBe(false)
      expect(result.action).toBe(FraudAction.BLOCK)
      expect(result.checks.some((c) => c.checkType === FraudCheckType.VELOCITY && !c.passed)).toBe(true)
    })

    it('should flag amount above threshold', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([
        {
          id: 'rule-1',
          name: 'Large Amount',
          checkType: 'AMOUNT_THRESHOLD',
          parameters: { maxAmount: 500 },
          action: FraudAction.FLAG,
          silentMode: false,
          cooldownSeconds: null,
        },
      ])

      const result = await service.evaluate('user-1', 'tx-1', 'DEPOSIT', 5000, 'GHS', {}, 10000)

      expect(result.passed).toBe(false)
      expect(result.score).toBeGreaterThan(0)
      expect(result.checks.some((c) => c.checkType === FraudCheckType.AMOUNT_THRESHOLD && !c.passed)).toBe(true)
    })

    it('should flag new device', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([
        {
          id: 'rule-2',
          name: 'New Device',
          checkType: 'NEW_DEVICE',
          parameters: {},
          action: FraudAction.REQUIRE_OTP,
          silentMode: false,
          cooldownSeconds: null,
        },
      ])
      prisma.device.findFirst.mockResolvedValue(null)

      const result = await service.evaluate('user-1', 'tx-1', 'DEPOSIT', 100, 'GHS', { deviceId: 'new-device' }, 1000)

      expect(result.passed).toBe(false)
      expect(result.action).toBe(FraudAction.REQUIRE_OTP)
    })

    it('should allow trusted device', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([
        {
          id: 'rule-2',
          name: 'New Device',
          checkType: 'NEW_DEVICE',
          parameters: {},
          action: FraudAction.REQUIRE_OTP,
          silentMode: false,
          cooldownSeconds: null,
        },
      ])
      prisma.device.findFirst.mockResolvedValue({ isTrusted: true })

      const result = await service.evaluate('user-1', 'tx-1', 'DEPOSIT', 100, 'GHS', { deviceId: 'trusted-device' }, 1000)

      expect(result.passed).toBe(true)
    })

    it('should create fraud flag for flagged transactions', async () => {
      prisma.fraudRule.findMany.mockResolvedValue([
        {
          id: 'rule-1',
          name: 'Large Amount',
          checkType: 'AMOUNT_THRESHOLD',
          parameters: { maxAmount: 100 },
          action: FraudAction.FLAG,
          silentMode: false,
          cooldownSeconds: null,
        },
      ])
      prisma.fraudFlag.create.mockResolvedValue({})

      const result = await service.evaluate('user-1', 'tx-1', 'WITHDRAWAL', 500, 'GHS', {}, 5000)

      expect(prisma.fraudFlag.create).toHaveBeenCalled()
      expect(prisma.transaction.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'tx-1' },
          data: expect.objectContaining({ fraudAction: FraudAction.FLAG }),
        }),
      )
    })
  })
})
