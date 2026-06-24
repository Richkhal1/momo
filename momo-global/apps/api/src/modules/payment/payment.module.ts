import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PaymentController } from './payment.controller'
import { PaymentService } from './payment.service'
import {
  MtnMomoProvider,
  TelecelCashProvider,
  AirtelTigoMoneyProvider,
  ProviderRegistry,
} from './providers'
import { PrismaModule } from '../../prisma/prisma.module'
import paymentConfig from '../../config/payment.config'

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forFeature(paymentConfig),
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    MtnMomoProvider,
    TelecelCashProvider,
    AirtelTigoMoneyProvider,
    ProviderRegistry,
  ],
  exports: [PaymentService, ProviderRegistry],
})
export class PaymentModule {}
