import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ReferralLinkService } from '../services/referral-link.service'
import { PrismaService } from '../../../prisma/prisma.service'

describe('ReferralLinkService', () => {
  let service: ReferralLinkService
  let prisma: any

  const mockLink = {
    id: 'link-1',
    userId: 'user-1',
    code: 'ABC12345',
    label: 'My Link',
    isActive: true,
    clicks: 0,
    uniqueClicks: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockPrisma = {
    referralLink: {
      create: jest.fn().mockResolvedValue(mockLink),
      findUnique: jest.fn().mockResolvedValue(mockLink),
      findFirst: jest.fn().mockResolvedValue(mockLink),
      findMany: jest.fn().mockResolvedValue([mockLink]),
      update: jest.fn().mockResolvedValue({ ...mockLink, isActive: false }),
      count: jest.fn().mockResolvedValue(1),
    },
    $queryRawUnsafe: jest.fn().mockResolvedValue([]),
    $executeRawUnsafe: jest.fn().mockResolvedValue(undefined),
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    mockPrisma.referralLink.findUnique.mockResolvedValue(mockLink)
    mockPrisma.referralLink.findFirst.mockResolvedValue(mockLink)

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralLinkService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<ReferralLinkService>(ReferralLinkService)
    prisma = module.get(PrismaService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('create', () => {
    it('should create a referral link', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue(null)
      const result = await service.create('user-1', { label: 'My Link' })
      expect(result).toEqual(mockLink)
      expect(prisma.referralLink.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: 'user-1', label: 'My Link' }),
        }),
      )
    })

    it('should generate a unique code', async () => {
      mockPrisma.referralLink.findUnique
        .mockResolvedValueOnce({ code: 'EXISTING' } as any)
        .mockResolvedValueOnce(null)

      const result = await service.create('user-1', {})
      expect(result).toBeDefined()
      expect(prisma.referralLink.create).toHaveBeenCalled()
    })

    it('should throw after too many code collisions', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue({ code: 'COLLISION' } as any)
      await expect(service.create('user-1', {})).rejects.toThrow(BadRequestException)
    })
  })

  describe('getLinks', () => {
    it('should return paginated links', async () => {
      const result = await service.getLinks('user-1', { page: 1, limit: 20 })
      expect(result.data).toHaveLength(1)
      expect(result.meta.total).toBe(1)
    })
  })

  describe('getLink', () => {
    it('should return a link by id', async () => {
      const result = await service.getLink('link-1', 'user-1')
      expect(result).toEqual(mockLink)
    })

    it('should throw if link not found', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(null)
      await expect(service.getLink('invalid', 'user-1')).rejects.toThrow(NotFoundException)
    })
  })

  describe('getLinkByCode', () => {
    it('should return active link by code', async () => {
      const result = await service.getLinkByCode('ABC12345')
      expect(result).toEqual(mockLink)
    })

    it('should throw if code not found', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue(null)
      await expect(service.getLinkByCode('INVALID')).rejects.toThrow(NotFoundException)
    })
  })

  describe('update', () => {
    it('should update a link', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(mockLink)
      const result = await service.update('link-1', 'user-1', { isActive: false })
      expect(result.isActive).toBe(false)
    })

    it('should throw if link not owned by user', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(null)
      await expect(service.update('link-1', 'other-user', {})).rejects.toThrow(NotFoundException)
    })
  })

  describe('delete', () => {
    it('should deactivate a link', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(mockLink)
      const result = await service.delete('link-1', 'user-1')
      expect(result.deleted).toBe(true)
    })
  })

  describe('trackClick', () => {
    it('should increment click count', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue(mockLink)
      const result = await service.trackClick('ABC12345', { ip: '127.0.0.1' })
      expect(result.tracked).toBe(true)
      expect(prisma.referralLink.update).toHaveBeenCalled()
    })

    it('should throw for invalid code', async () => {
      mockPrisma.referralLink.findUnique.mockResolvedValue(null)
      await expect(service.trackClick('INVALID')).rejects.toThrow(NotFoundException)
    })
  })

  describe('getClicks', () => {
    it('should return click analytics', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(mockLink)
      mockPrisma.$queryRawUnsafe.mockResolvedValue([{ id: 'click-1', ip: '127.0.0.1', userAgent: null, createdAt: new Date() }])
      const result = await service.getClicks('link-1', 'user-1')
      expect(result.code).toBe('ABC12345')
    })

    it('should throw if link not owned', async () => {
      mockPrisma.referralLink.findFirst.mockResolvedValue(null)
      await expect(service.getClicks('link-1', 'other-user')).rejects.toThrow(NotFoundException)
    })
  })
})
