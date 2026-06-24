import { Module } from '@nestjs/common'
import { CardController } from './card.controller'
import { CardService } from './card.service'
import { CardCryptoService, CardExpirationService, CardAuditService } from './services'
import { CardProviderRegistry, StripeIssuingProvider, MarqetaProvider } from './providers'
import { PrismaModule } from '../../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [CardController],
  providers: [
    CardService,
    CardCryptoService,
    CardExpirationService,
    CardAuditService,
    StripeIssuingProvider,
    MarqetaProvider,
    {
      provide: CardProviderRegistry,
      useFactory: (stripe: StripeIssuingProvider, marqeta: MarqetaProvider) => {
        return new CardProviderRegistry([stripe, marqeta])
      },
      inject: [StripeIssuingProvider, MarqetaProvider],
    },
  ],
  exports: [CardService, CardExpirationService, CardCryptoService],
})
export class CardModule {}
