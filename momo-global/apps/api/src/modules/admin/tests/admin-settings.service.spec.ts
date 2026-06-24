import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException } from '@nestjs/common'
import { AdminSettingsService } from '../services/admin-settings.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('AdminSettingsService', () => {
  let service: AdminSettingsService
  let prisma: any

  beforeEach(async () => {
    prisma = {
      systemSetting: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminSettingsService, { provide: PrismaService, useValue: prisma }],
    }).compile()
    service = module.get<AdminSettingsService>(AdminSettingsService)
  })

  describe('getAll', () => {
    it('should return all settings', async () => {
      prisma.systemSetting.findMany.mockResolvedValue([{ key: 'max_withdrawal', value: 10000 }])
      const result = await service.getAll()
      expect(result).toHaveLength(1)
    })

    it('should filter by group', async () => {
      prisma.systemSetting.findMany.mockResolvedValue([])
      await service.getAll('limits')
      expect(prisma.systemSetting.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { group: 'limits' } }),
      )
    })
  })

  describe('getByKey', () => {
    it('should return setting by key', async () => {
      prisma.systemSetting.findUnique.mockResolvedValue({ key: 'test_key', value: 'test_val' })
      const result = await service.getByKey('test_key')
      expect(result.key).toBe('test_key')
    })

    it('should throw if not found', async () => {
      prisma.systemSetting.findUnique.mockResolvedValue(null)
      await expect(service.getByKey('missing')).rejects.toThrow(NotFoundException)
    })
  })

  describe('set', () => {
    it('should update existing setting', async () => {
      prisma.systemSetting.findUnique.mockResolvedValue({ key: 'existing', value: 'old', group: 'general' })
      prisma.systemSetting.update.mockResolvedValue({ key: 'existing', value: 'new' })
      const result = await service.set('existing', 'new')
      expect(prisma.systemSetting.update).toHaveBeenCalled()
    })

    it('should create new setting if not exists', async () => {
      prisma.systemSetting.findUnique.mockResolvedValue(null)
      prisma.systemSetting.create.mockResolvedValue({ key: 'new_key', value: 'val' })
      await service.set('new_key', 'val', 'general', 'A test setting')
      expect(prisma.systemSetting.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ key: 'new_key' }) }),
      )
    })
  })

  describe('getGrouped', () => {
    it('should return settings grouped by group', async () => {
      prisma.systemSetting.findMany.mockResolvedValue([
        { key: 'a', value: 1, group: 'limits' },
        { key: 'b', value: 2, group: 'limits' },
        { key: 'c', value: 3, group: 'general' },
      ])
      const result = await service.getGrouped()
      expect(Object.keys(result)).toEqual(expect.arrayContaining(['limits', 'general']))
      expect(result.limits).toHaveLength(2)
      expect(result.general).toHaveLength(1)
    })
  })
})
