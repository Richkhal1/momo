import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common'
import { AdminTransactionService } from '../services/admin-transaction.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/transactions')
export class AdminTransactionController {
  constructor(private readonly service: AdminTransactionService) {}

  @Get()
  @AdminPermissions('transactions:read')
  async list(@Query() query: any) {
    return this.service.list(query)
  }

  @Get('stats')
  @AdminPermissions('transactions:read')
  async stats(@Query('days') days?: number) {
    return this.service.getVolumeStats(days ? +days : 30)
  }

  @Get(':id')
  @AdminPermissions('transactions:read')
  async get(@Param('id') id: string) {
    return this.service.getById(id)
  }
}
