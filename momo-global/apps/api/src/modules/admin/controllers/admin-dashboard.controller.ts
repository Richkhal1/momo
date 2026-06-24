import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { AdminDashboardService } from '../services/admin-dashboard.service'
import { AdminPermissions } from '../guards/admin-permission.decorator'
import { AdminGuard } from '../guards/admin.guard'

@UseGuards(AdminGuard)
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly service: AdminDashboardService) {}

  @Get('metrics')
  @AdminPermissions('dashboard:read')
  async getMetrics() {
    return this.service.getMetrics()
  }

  @Get('revenue')
  @AdminPermissions('dashboard:read')
  async getRevenue(@Query('days') days?: number) {
    return this.service.getRevenueSummary(days ? +days : 30)
  }

  @Get('health')
  @AdminPermissions('dashboard:read')
  async getHealth() {
    return this.service.getSystemHealth()
  }

  @Get('stats')
  @AdminPermissions('dashboard:read')
  async getStats() {
    return this.service.getDashboardStats()
  }
}
