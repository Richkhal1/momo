import { Injectable, NotFoundException } from '@nestjs/common'
import { PaymentProvider } from '../interfaces'
import { MtnMomoProvider } from './mtn-momo.provider'
import { TelecelCashProvider } from './telecel-cash.provider'
import { AirtelTigoMoneyProvider } from './airteltigo-money.provider'

@Injectable()
export class ProviderRegistry {
  private readonly providers = new Map<string, PaymentProvider>()

  constructor(
    private readonly mtnMomoProvider: MtnMomoProvider,
    private readonly telecelCashProvider: TelecelCashProvider,
    private readonly airtelTigoProvider: AirtelTigoMoneyProvider,
  ) {
    this.register(mtnMomoProvider)
    this.register(telecelCashProvider)
    this.register(airtelTigoProvider)
  }

  private register(provider: PaymentProvider): void {
    this.providers.set(provider.providerSlug, provider)
  }

  getProvider(slug: string): PaymentProvider {
    const provider = this.providers.get(slug)
    if (!provider) {
      const available = Array.from(this.providers.keys()).join(', ')
      throw new NotFoundException(
        `Payment provider "${slug}" not supported. Available: ${available}`,
      )
    }
    return provider
  }

  getAllProviders(): PaymentProvider[] {
    return Array.from(this.providers.values())
  }

  getProviderNames(): string[] {
    return Array.from(this.providers.keys())
  }
}
