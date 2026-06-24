import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common'
import { AdminFraudService } from '../services/admin-fraud.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/fraud')
export class AdminFraudController {
  constructor(private readonly service: AdminFraudService) {}

  @Get('flags')
  @AdminPermissions('fraud:read')
  async listFlags(@Query() query: any) {
    return this.service.listFlags(query)
  }

  @Post('flags/:id/resolve')
  @AdminPermissions('fraud:manage')
  async resolveFlag(@Param('id') id: string, @Body() body: { resolution: string; resolvedBy: string }) {
    return this.service.resolveFlag(id, body.resolution, body.resolvedBy)
  }

  @Get('stats')
  @AdminPermissions('fraud:read')
  async stats() {
    return this.service.getStats()
  }

  @Get('rules')
  @AdminPermissions('fraud:read')
  async listRules() {
    return this.service.listRules()
  }

  @Post('rules')
  @AdminPermissions('fraud:manage')
  async createRule(@Body() body: any) {
    return this.service.createRule(body)
  }

  @Patch('rules/:id')
  @AdminPermissions('fraud:manage')
  async updateRule(@Param('id') id: string, @Body() body: any) {
    return this.service.updateRule(id, body)
  }

  @Delete('rules/:id')
  @AdminPermissions('fraud:manage')
  async deleteRule(@Param('id') id: string) {
    return this.service.deleteRule(id)
  }
}
