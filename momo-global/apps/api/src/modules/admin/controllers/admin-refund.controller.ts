import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminRefundService } from '../services/admin-refund.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/refunds')
export class AdminRefundController {
  constructor(private readonly service: AdminRefundService) {}

  @Get()
  @AdminPermissions('refunds:read')
  async list(@Query() query: any) {
    return this.service.list(query)
  }

  @Post()
  @AdminPermissions('refunds:process')
  async create(@Body() body: { transactionId: string; adminUserId: string; reason: string }) {
    return this.service.processRefund(body.transactionId, body.adminUserId, body.reason)
  }

  @Post(':id/approve')
  @AdminPermissions('refunds:approve')
  async approve(@Param('id') id: string) {
    return this.service.approveRefund(id)
  }

  @Post(':id/reject')
  @AdminPermissions('refunds:approve')
  async reject(@Param('id') id: string) {
    return this.service.rejectRefund(id)
  }
}
