import { Injectable, NotFoundException } from '@nestjs/common'
import { CardProvider } from '../interfaces'

@Injectable()
export class CardProviderRegistry {
  private readonly providers = new Map<string, CardProvider>()

  constructor(
    providers: CardProvider[],
  ) {
    for (const provider of providers) {
      this.providers.set(provider.providerSlug, provider)
    }
  }

  getProvider(slug: string): CardProvider {
    const provider = this.providers.get(slug)
    if (!provider) {
      const available = Array.from(this.providers.keys()).join(', ')
      throw new NotFoundException(
        `Card provider "${slug}" not available. Available: ${available}`,
      )
    }
    return provider
  }

  getDefaultProvider(): CardProvider {
    return this.providers.values().next().value
  }

  getAllProviders(): CardProvider[] {
    return Array.from(this.providers.values())
  }
}
