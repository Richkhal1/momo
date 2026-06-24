import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PrismaService } from '../../../prisma/prisma.service'
import { ADMIN_PERMISSIONS_KEY } from './admin-permission.decorator'

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const user = request.user
    if (!user) throw new UnauthorizedException('Authentication required')

    const admin = await this.prisma.admin.findUnique({
      where: { userId: user.sub },
      include: {
        user: {
          include: {
            assignedRoles: {
              include: {
                role: {
                  include: { permissions: { include: { permission: true } } },
                },
              },
            },
          },
        },
      },
    })
    if (!admin) throw new ForbiddenException('Admin access required')

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(ADMIN_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!requiredPermissions || requiredPermissions.length === 0) return true

    if (admin.isSuperAdmin) return true

    const userPermissions = new Set<string>()
    for (const ur of admin.user.assignedRoles) {
      for (const rp of ur.role.permissions) {
        userPermissions.add(rp.permission.slug)
      }
    }
    const hasAll = requiredPermissions.every((p) => userPermissions.has(p))
    if (!hasAll) {
      const missing = requiredPermissions.filter((p) => !userPermissions.has(p))
      throw new ForbiddenException(`Missing permissions: ${missing.join(', ')}`)
    }
    return true
  }
}
