import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException } from '@nestjs/common'
import { AdminUserService } from '../services/admin-user.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { KycTier } from '@prisma/client'

describe('AdminUserService', () => {
  let service: AdminUserService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      user: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), findUniqueOrThrow: jest.fn(), update: jest.fn() },
      auditLog: { findMany: jest.fn(), count: jest.fn() },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminUserService, { provide: PrismaService, useValue: prisma }],
    }).compile()
    service = module.get<AdminUserService>(AdminUserService)
  })

  describe('list', () => {
    it('should return paginated users', async () => {
      prisma.user.findMany.mockResolvedValue([{ id: 'user-1', firstName: 'John' }])
      prisma.user.count.mockResolvedValue(1)
      const result = await service.list({ page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('should filter by search term', async () => {
      prisma.user.findMany.mockResolvedValue([])
      prisma.user.count.mockResolvedValue(0)
      await service.list({ search: 'john@test.com' })
      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ OR: expect.any(Array) }) }),
      )
    })
  })

  describe('getById', () => {
    it('should return user if found', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', deletedAt: null, virtualCards: [], bankAccounts: [], momoAccounts: [], addresses: [], assignedRoles: [], admin: null, _count: { transactions: 5, supportTickets: 2, sessions: 3, devices: 2 } })
      const result = await service.getById('user-1')
      expect(result.id).toBe('user-1')
    })

    it('should throw if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null)
      await expect(service.getById('not-found')).rejects.toThrow(NotFoundException)
    })
  })

  describe('updateUser', () => {
    it('should update and return user', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({ id: 'user-1' })
      prisma.user.update.mockResolvedValue({ id: 'user-1', firstName: 'Updated' })
      const result = await service.updateUser('user-1', { firstName: 'Updated' })
      expect(result.firstName).toBe('Updated')
    })
  })

  describe('verifyKyc', () => {
    it('should update KYC tier', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({ id: 'user-1' })
      prisma.user.update.mockResolvedValue({ id: 'user-1', kycTier: KycTier.VERIFIED })
      const result = await service.verifyKyc('user-1', KycTier.VERIFIED)
      expect(result.kycTier).toBe(KycTier.VERIFIED)
    })
  })
})
