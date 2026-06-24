import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class AdminRbacService {
  constructor(private prisma: PrismaService) {}

  async listRoles() {
    return this.prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { priority: 'asc' },
    })
  }

  async createRole(data: { name: string; slug: string; description?: string; priority?: number }) {
    const existing = await this.prisma.role.findUnique({ where: { slug: data.slug } })
    if (existing) throw new ConflictException('Role slug already exists')
    return this.prisma.role.create({ data })
  }

  async updateRole(id: string, data: { name?: string; description?: string; priority?: number }) {
    await this.prisma.role.findUniqueOrThrow({ where: { id } })
    return this.prisma.role.update({ where: { id }, data })
  }

  async deleteRole(id: string) {
    const role = await this.prisma.role.findUniqueOrThrow({ where: { id } })
    if (role.isSystem) throw new ConflictException('Cannot delete system role')
    return this.prisma.role.delete({ where: { id } })
  }

  async listPermissions(group?: string) {
    const where: any = {}
    if (group) where.group = group
    return this.prisma.permission.findMany({ where, orderBy: [{ group: 'asc' }, { name: 'asc' }] })
  }

  async assignPermissionToRole(roleId: string, permissionId: string) {
    await this.prisma.role.findUniqueOrThrow({ where: { id: roleId } })
    await this.prisma.permission.findUniqueOrThrow({ where: { id: permissionId } })
    return this.prisma.rolePermission.create({ data: { roleId, permissionId } })
  }

  async removePermissionFromRole(roleId: string, permissionId: string) {
    return this.prisma.rolePermission.delete({ where: { roleId_permissionId: { roleId, permissionId } } })
  }

  async assignRoleToUser(userId: string, roleId: string, assignedBy?: string) {
    await this.prisma.user.findUniqueOrThrow({ where: { id: userId } })
    await this.prisma.role.findUniqueOrThrow({ where: { id: roleId } })
    return this.prisma.userRole.create({ data: { userId, roleId, assignedBy } })
  }

  async removeRoleFromUser(userId: string, roleId: string) {
    return this.prisma.userRole.delete({ where: { userId_roleId: { userId, roleId } } })
  }

  async getUserRoles(userId: string) {
    return this.prisma.userRole.findMany({
      where: { userId },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    })
  }
}
