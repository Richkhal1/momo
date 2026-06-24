import { Test, TestingModule } from '@nestjs/testing'
import { Reflector } from '@nestjs/core'
import { ForbiddenException, UnauthorizedException } from '@nestjs/common'
import { AdminGuard } from '../guards/admin.guard'
import { PrismaService } from '../../../prisma/prisma.service'

describe('AdminGuard', () => {
  let guard: AdminGuard
  let prisma: any
  let reflector: any

  const mockContext = (user?: any, permissions?: string[]) => ({
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  }) as any

  beforeEach(async () => {
    prisma = { admin: { findUnique: jest.fn() } }
    reflector = { getAllAndOverride: jest.fn() }
    guard = new AdminGuard(reflector, prisma)
  })

  it('should throw UnauthorizedException if no user', async () => {
    await expect(guard.canActivate(mockContext(undefined))).rejects.toThrow(UnauthorizedException)
  })

  it('should throw ForbiddenException if not admin', async () => {
    prisma.admin.findUnique.mockResolvedValue(null)
    await expect(guard.canActivate(mockContext({ sub: 'user-1' }))).rejects.toThrow(ForbiddenException)
  })

  it('should allow super admin without permission check', async () => {
    prisma.admin.findUnique.mockResolvedValue({ isSuperAdmin: true, user: { assignedRoles: [] } })
    reflector.getAllAndOverride.mockReturnValue(['dashboard:read'])
    const result = await guard.canActivate(mockContext({ sub: 'admin-1' }))
    expect(result).toBe(true)
  })

  it('should allow admin with required permissions', async () => {
    prisma.admin.findUnique.mockResolvedValue({
      isSuperAdmin: false,
      user: {
        assignedRoles: [{
          role: { permissions: [{ permission: { slug: 'dashboard:read' } }] },
        }],
      },
    })
    reflector.getAllAndOverride.mockReturnValue(['dashboard:read'])
    const result = await guard.canActivate(mockContext({ sub: 'admin-1' }))
    expect(result).toBe(true)
  })

  it('should allow when no permissions required', async () => {
    prisma.admin.findUnique.mockResolvedValue({ isSuperAdmin: false, user: { assignedRoles: [] } })
    reflector.getAllAndOverride.mockReturnValue(undefined)
    const result = await guard.canActivate(mockContext({ sub: 'admin-1' }))
    expect(result).toBe(true)
  })

  it('should throw ForbiddenException if missing permissions', async () => {
    prisma.admin.findUnique.mockResolvedValue({
      isSuperAdmin: false,
      user: { assignedRoles: [{ role: { permissions: [] } }] },
    })
    reflector.getAllAndOverride.mockReturnValue(['settings:update'])
    await expect(guard.canActivate(mockContext({ sub: 'admin-1' }))).rejects.toThrow(ForbiddenException)
  })
})
