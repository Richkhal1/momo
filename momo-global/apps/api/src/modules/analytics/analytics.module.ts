import { Module } from '@nestjs/common'
import { PrismaModule } from '../../prisma/prisma.module'
import {
  AnalyticsEventService,
  MetricAggregationService,
  RetentionAnalyticsService,
  RevenueAnalyticsService,
  AdminReportService,
} from './services'
import {
  AnalyticsController,
  AdminAnalyticsController,
} from './controllers'

@Module({
  imports: [PrismaModule],
  controllers: [AnalyticsController, AdminAnalyticsController],
  providers: [
    AnalyticsEventService,
    MetricAggregationService,
    RetentionAnalyticsService,
    RevenueAnalyticsService,
    AdminReportService,
  ],
  exports: [
    AnalyticsEventService,
    MetricAggregationService,
    RetentionAnalyticsService,
    RevenueAnalyticsService,
    AdminReportService,
  ],
})
export class AnalyticsModule {}
