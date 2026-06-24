import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import {
  AnalyticsEventService,
  MetricAggregationService,
  RetentionAnalyticsService,
  RevenueAnalyticsService,
} from '../services'
import {
  TrackEventDto,
  BatchEventDto,
  MetricQueryDto,
  RetentionQueryDto,
  ReportQueryDto,
  TimeSeriesQueryDto,
} from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { CurrentUser, Public, Throttle } from '../../../common/decorators'
import { JwtPayload } from '../../auth/interfaces'

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly events: AnalyticsEventService,
    private readonly metrics: MetricAggregationService,
    private readonly retention: RetentionAnalyticsService,
    private readonly revenue: RevenueAnalyticsService,
  ) {}

  @Post('events')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Track a single analytics event' })
  async trackEvent(
    @CurrentUser() user: JwtPayload,
    @Body() dto: TrackEventDto,
    @Req() req: Request,
  ) {
    return this.events.track(user.sub, dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post('events/batch')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Batch track analytics events' })
  async trackBatch(
    @CurrentUser() user: JwtPayload,
    @Body() dto: BatchEventDto,
    @Req() req: Request,
  ) {
    return this.events.trackBatch(user.sub, dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post('events/anonymous')
  @Public()
  @Throttle(60, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Track anonymous event (public, rate-limited)' })
  async trackAnonymous(@Body() dto: TrackEventDto, @Req() req: Request) {
    return this.events.track(null, dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Get('events')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Query analytics events' })
  async getEvents(
    @Query('event') event?: string,
    @Query('category') category?: string,
    @Query('userId') userId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.events.getEvents({ event, category, userId, startDate, endDate, page, limit })
  }

  @Get('events/categories')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get event categories with counts' })
  async getCategories() {
    return this.events.getEventCategories()
  }

  @Get('events/names')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get event names, optionally filtered by category' })
  async getEventNames(@Query('category') category?: string) {
    return this.events.getEventNames(category)
  }

  @Get('events/stats/:event')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get stats for a specific event' })
  @ApiParam({ name: 'event' })
  async getEventStats(
    @Param('event') event: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.events.getEventStats(event, startDate, endDate)
  }

  @Get('metrics')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get available metric names' })
  async getMetricNames() {
    return this.metrics.getMetricNames()
  }

  @Get('metrics/:metric')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get time-series data for a metric' })
  @ApiParam({ name: 'metric' })
  async getMetric(
    @Param('metric') metric: string,
    @Query() query: MetricQueryDto,
  ) {
    return this.metrics.getMetrics(metric, query)
  }

  @Get('metrics/:metric/summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get summary for a metric (today, yesterday, total)' })
  @ApiParam({ name: 'metric' })
  async getMetricSummary(
    @Param('metric') metric: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.metrics.getMetricSummary(metric, startDate, endDate)
  }

  @Get('metrics/:metric/dimensions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get available dimensions for a metric' })
  @ApiParam({ name: 'metric' })
  async getDimensions(@Param('metric') metric: string) {
    return this.metrics.getDimensions(metric)
  }

  @Get('retention')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get retention cohort data' })
  async getRetention(@Query() query: RetentionQueryDto) {
    return this.retention.getRetentionData(query)
  }

  @Get('retention/latest')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get latest retention cohorts' })
  async getLatestRetention(@Query('limit') limit?: number) {
    return this.retention.getLatestCohorts(limit || 10)
  }

  @Get('revenue')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get revenue summary' })
  async getRevenueSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.revenue.getRevenueSummary(startDate, endDate)
  }

  @Get('revenue/timeseries')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get revenue time series' })
  async getRevenueTimeSeries(
    @Query('granularity') granularity?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.revenue.getRevenueTimeSeries(
      (granularity || 'day') as 'day' | 'week' | 'month',
      startDate,
      endDate,
    )
  }

  @Get('revenue/breakdown')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get daily revenue breakdown by type' })
  async getDailyBreakdown(@Query('date') date?: string) {
    return this.revenue.getDailyRevenueBreakdown(date)
  }

  @Get('revenue/fee-rate/:type')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get effective fee rate for a transaction type' })
  @ApiParam({ name: 'type' })
  async getFeeRate(
    @Param('type') type: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.revenue.getFeeRate(type, startDate, endDate)
  }

  @Post('backfill')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Backfill daily metrics from a start date' })
  async backfill(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate?: string,
  ) {
    const metricsResult = await this.metrics.runBackfill(startDate, endDate)
    const retentionResult = await this.retention.runBackfill(startDate, endDate)
    return { metrics: metricsResult, retention: retentionResult }
  }
}
