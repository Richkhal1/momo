import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common'
import { AdminCardService } from '../services/admin-card.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/cards')
export class AdminCardController {
  constructor(private readonly service: AdminCardService) {}

  @Get()
  @AdminPermissions('cards:read')
  async list(@Query() query: any) {
    return this.service.list(query)
  }

  @Get('stats')
  @AdminPermissions('cards:read')
  async stats() {
    return this.service.getStats()
  }

  @Get(':id')
  @AdminPermissions('cards:read')
  async get(@Param('id') id: string) {
    return this.service.getById(id)
  }

  @Post(':id/freeze')
  @AdminPermissions('cards:manage')
  async freeze(@Param('id') id: string) {
    return this.service.freezeCard(id)
  }

  @Post(':id/unfreeze')
  @AdminPermissions('cards:manage')
  async unfreeze(@Param('id') id: string) {
    return this.service.unfreezeCard(id)
  }

  @Post(':id/close')
  @AdminPermissions('cards:manage')
  async close(@Param('id') id: string) {
    return this.service.closeCard(id)
  }
}
