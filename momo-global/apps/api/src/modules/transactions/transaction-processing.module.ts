import { Module, Global } from '@nestjs/common'
import { BullModule } from '@nestjs/bullmq'
import { PrismaModule } from '../../prisma/prisma.module'
import { RedisModule } from '../../redis/redis.module'
import { ConfigModule, ConfigService } from '@nestjs/config'

import { TransactionProcessingService } from './services/transaction-processing.service'
import { TransactionValidationService } from './services/transaction-validation.service'
import { TransactionFraudService } from './services/transaction-fraud.service'
import { TransactionBalanceService } from './services/transaction-balance.service'
import { TransactionWebhookService } from './services/transaction-webhook.service'
import { TransactionRetryService } from './services/transaction-retry.service'
import { TransactionCronService } from './services/transaction-cron.service'

import { ValidationProcessor } from './processors/validation.processor'
import { FraudProcessor } from './processors/fraud.processor'
import { ExecutionProcessor } from './processors/execution.processor'
import { WebhookProcessor } from './processors/webhook.processor'

@Global()
@Module({
  imports: [
    PrismaModule,
    RedisModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host', 'localhost'),
          port: config.get<number>('redis.port', 6379),
          password: config.get<string>('redis.password'),
        },
        defaultJobOptions: {
          removeOnComplete: 1000,
          removeOnFail: 5000,
          attempts: 1,
        },
      }),
    }),
    BullModule.registerQueue(
      { name: 'transaction-validation' },
      { name: 'transaction-fraud' },
      { name: 'transaction-execution' },
      { name: 'transaction-webhook' },
    ),
  ],
  providers: [
    TransactionProcessingService,
    TransactionValidationService,
    TransactionFraudService,
    TransactionBalanceService,
    TransactionWebhookService,
    TransactionRetryService,
    TransactionCronService,
    ValidationProcessor,
    FraudProcessor,
    ExecutionProcessor,
    WebhookProcessor,
  ],
  exports: [
    TransactionProcessingService,
    TransactionValidationService,
    TransactionFraudService,
    TransactionBalanceService,
  ],
})
export class TransactionProcessingModule {}
