import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminTicketService } from '../services/admin-ticket.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'
import { TicketStatus, TicketPriority } from '@prisma/client'

@UseGuards(AdminGuard)
@Controller('admin/tickets')
export class AdminTicketController {
  constructor(private readonly service: AdminTicketService) {}

  @Get()
  @AdminPermissions('tickets:read')
  async list(@Query() query: any) {
    return this.service.list(query)
  }

  @Get('stats')
  @AdminPermissions('tickets:read')
  async stats() {
    return this.service.getStats()
  }

  @Get(':id')
  @AdminPermissions('tickets:read')
  async get(@Param('id') id: string) {
    return this.service.getById(id)
  }

  @Post(':id/assign')
  @AdminPermissions('tickets:manage')
  async assign(@Param('id') id: string, @Body('adminUserId') adminUserId: string) {
    return this.service.assignTicket(id, adminUserId)
  }

  @Patch(':id/status')
  @AdminPermissions('tickets:manage')
  async updateStatus(@Param('id') id: string, @Body('status') status: TicketStatus) {
    return this.service.updateStatus(id, status)
  }

  @Post(':id/reply')
  @AdminPermissions('tickets:manage')
  async reply(@Param('id') id: string, @Body() body: { senderId: string; message: string; attachments?: any[] }) {
    return this.service.reply(id, body.senderId, body.message, body.attachments)
  }
}
