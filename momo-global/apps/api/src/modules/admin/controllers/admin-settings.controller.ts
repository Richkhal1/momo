import { Controller, Get, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminSettingsService } from '../services/admin-settings.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly service: AdminSettingsService) {}

  @Get()
  @AdminPermissions('settings:read')
  async getAll(@Query('group') group?: string) {
    return this.service.getAll(group)
  }

  @Get('grouped')
  @AdminPermissions('settings:read')
  async getGrouped() {
    return this.service.getGrouped()
  }

  @Get(':key')
  @AdminPermissions('settings:read')
  async getByKey(@Param('key') key: string) {
    return this.service.getByKey(key)
  }

  @Put(':key')
  @AdminPermissions('settings:update')
  async set(@Param('key') key: string, @Body() body: { value: any; group?: string; description?: string; updatedBy?: string }) {
    return this.service.set(key, body.value, body.group, body.description, body.updatedBy)
  }

  @Delete(':key')
  @AdminPermissions('settings:update')
  async delete(@Param('key') key: string) {
    return this.service.delete(key)
  }
}
