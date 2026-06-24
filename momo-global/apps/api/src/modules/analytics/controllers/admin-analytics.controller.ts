import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Response } from 'express'
import { AdminReportService } from '../services'
import { ReportQueryDto } from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { AdminPermissions } from '../../admin/guards/admin-permission.decorator'
import { AdminGuard } from '../../admin/guards/admin.guard'

@ApiTags('Admin Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/analytics')
export class AdminAnalyticsController {
  constructor(private readonly reports: AdminReportService) {}

  @Get('dashboard')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get full admin dashboard (overview + time series + retention + revenue)' })
  async getDashboard(@Query() query: ReportQueryDto) {
    return this.reports.getFullDashboard(query)
  }

  @Get('overview')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get dashboard overview snapshot' })
  async getOverview(@Query() query: ReportQueryDto) {
    return this.reports.getDashboardOverview(query)
  }

  @Get('timeseries')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get time-series data for all metrics' })
  async getTimeSeries(@Query() query: ReportQueryDto) {
    return this.reports.getTimeSeriesReport(query)
  }

  @Get('growth')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get growth report (daily signups + cumulative users)' })
  async getGrowth(@Query() query: ReportQueryDto) {
    return this.reports.getGrowthReport(query)
  }

  @Get('retention')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get retention report' })
  async getRetention(@Query() query: ReportQueryDto) {
    return this.reports.getRetentionReport(query)
  }

  @Get('revenue')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get revenue report' })
  async getRevenue(@Query() query: ReportQueryDto) {
    return this.reports.getRevenueReport(query)
  }

  @Get('alerts')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get admin alerts (failures, pending payouts, fraud flags, etc.)' })
  async getAlerts() {
    return this.reports.getAdminAlerts()
  }

  @Get('health')
  @AdminPermissions('analytics:read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get system health status' })
  async getHealth() {
    return this.reports.getSystemHealth()
  }

  @Get('export/:metric')
  @AdminPermissions('analytics:export')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Export metric data as CSV' })
  @ApiParam({ name: 'metric' })
  async exportCsv(
    @Res() res: Response,
    @Param('metric') metric: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const csv = await this.reports.exportCsv(metric, startDate, endDate)
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="${metric}-${new Date().toISOString().slice(0, 10)}.csv"`)
    res.send(csv)
  }
}
