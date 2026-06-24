import { Module } from '@nestjs/common'
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core'
import { ConfigModule } from '@nestjs/config'
import { AuthModule } from './modules/auth/auth.module'
import { WalletModule } from './modules/wallet/wallet.module'
import { PaymentModule } from './modules/payment/payment.module'
import { CardModule } from './modules/cards/card.module'
import { TransactionProcessingModule } from './modules/transactions/transaction-processing.module'
import { NotificationModule } from './modules/notifications/notification.module'
import { AdminModule } from './modules/admin/admin.module'
import { ReferralModule } from './modules/referral/referral.module'
import { AnalyticsModule } from './modules/analytics/analytics.module'
import { PrismaModule } from './prisma/prisma.module'
import { RedisModule } from './redis/redis.module'
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter'
import { AuditInterceptor } from './common/interceptors/audit.interceptor'
import { HealthController } from './health.controller'
import authConfig from './config/auth.config'
import redisConfig from './config/redis.config'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [authConfig, redisConfig],
      envFilePath: '.env',
    }),
    PrismaModule,
    RedisModule,
    AuthModule,
    WalletModule,
    PaymentModule,
    CardModule,
    TransactionProcessingModule,
    NotificationModule,
    AdminModule,
    ReferralModule,
    AnalyticsModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
})
export class AppModule {}
