import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminUserService } from '../services/admin-user.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'
import { KycTier } from '@prisma/client'

@UseGuards(AdminGuard)
@Controller('admin/users')
export class AdminUserController {
  constructor(private readonly service: AdminUserService) {}

  @Get()
  @AdminPermissions('users:read')
  async list(@Query() query: any) {
    return this.service.list(query)
  }

  @Get(':id')
  @AdminPermissions('users:read')
  async get(@Param('id') id: string) {
    return this.service.getById(id)
  }

  @Patch(':id')
  @AdminPermissions('users:update')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.service.updateUser(id, body)
  }

  @Post(':id/suspend')
  @AdminPermissions('users:suspend')
  async suspend(@Param('id') id: string, @Body('reason') reason?: string) {
    return this.service.suspendUser(id, reason)
  }

  @Post(':id/activate')
  @AdminPermissions('users:update')
  async activate(@Param('id') id: string) {
    return this.service.activateUser(id)
  }

  @Post(':id/verify-kyc')
  @AdminPermissions('users:verify_kyc')
  async verifyKyc(@Param('id') id: string, @Body('tier') tier: KycTier) {
    return this.service.verifyKyc(id, tier)
  }

  @Get(':id/activity')
  @AdminPermissions('users:read')
  async activity(@Param('id') id: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.service.getActivityLog(id, page ? +page : 1, limit ? +limit : 20)
  }
}
