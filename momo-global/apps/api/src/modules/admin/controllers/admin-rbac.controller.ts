import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminRbacService } from '../services/admin-rbac.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/rbac')
export class AdminRbacController {
  constructor(private readonly service: AdminRbacService) {}

  @Get('roles')
  @AdminPermissions('rbac:read')
  async listRoles() {
    return this.service.listRoles()
  }

  @Post('roles')
  @AdminPermissions('rbac:manage')
  async createRole(@Body() body: { name: string; slug: string; description?: string; priority?: number }) {
    return this.service.createRole(body)
  }

  @Post('roles/:id')
  @AdminPermissions('rbac:manage')
  async updateRole(@Param('id') id: string, @Body() body: any) {
    return this.service.updateRole(id, body)
  }

  @Delete('roles/:id')
  @AdminPermissions('rbac:manage')
  async deleteRole(@Param('id') id: string) {
    return this.service.deleteRole(id)
  }

  @Get('permissions')
  @AdminPermissions('rbac:read')
  async listPermissions(@Query('group') group?: string) {
    return this.service.listPermissions(group)
  }

  @Post('roles/:roleId/permissions/:permissionId')
  @AdminPermissions('rbac:manage')
  async assignPermission(@Param('roleId') roleId: string, @Param('permissionId') permissionId: string) {
    return this.service.assignPermissionToRole(roleId, permissionId)
  }

  @Delete('roles/:roleId/permissions/:permissionId')
  @AdminPermissions('rbac:manage')
  async removePermission(@Param('roleId') roleId: string, @Param('permissionId') permissionId: string) {
    return this.service.removePermissionFromRole(roleId, permissionId)
  }

  @Post('users/:userId/roles/:roleId')
  @AdminPermissions('rbac:manage')
  async assignRole(@Param('userId') userId: string, @Param('roleId') roleId: string, @Body('assignedBy') assignedBy?: string) {
    return this.service.assignRoleToUser(userId, roleId, assignedBy)
  }

  @Delete('users/:userId/roles/:roleId')
  @AdminPermissions('rbac:manage')
  async removeRole(@Param('userId') userId: string, @Param('roleId') roleId: string) {
    return this.service.removeRoleFromUser(userId, roleId)
  }

  @Get('users/:userId/roles')
  @AdminPermissions('rbac:read')
  async getUserRoles(@Param('userId') userId: string) {
    return this.service.getUserRoles(userId)
  }
}
