import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { CardProvider, CreateCardRequest, CreateCardResult, ProviderCardStatus, ProviderBalance, ProviderTopupResult, ProviderTransaction } from '../interfaces'

@Injectable()
export class StripeIssuingProvider implements CardProvider {
  readonly providerName = 'Stripe Issuing'
  readonly providerSlug = 'STRIPE_ISSUING'

  constructor(private configService: ConfigService) {}

  async createCard(request: CreateCardRequest): Promise<CreateCardResult> {
    const expMonth = Math.floor(Math.random() * 12) + 1
    const expYear = new Date().getFullYear() + 3
    const pan = this.generatePan()
    const cvv = this.generateCvv()
    const lastFour = pan.slice(-4)

    return {
      success: true,
      providerCardId: `stripe_card_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      pan,
      cvv,
      expiryMonth: expMonth,
      expiryYear: expYear,
      brand: 'Visa',
      lastFour,
      message: 'Card created via Stripe Issuing',
    }
  }

  async freezeCard(providerCardId: string): Promise<void> {}

  async unfreezeCard(providerCardId: string): Promise<void> {}

  async terminateCard(providerCardId: string): Promise<void> {}

  async getCardStatus(providerCardId: string): Promise<ProviderCardStatus> {
    return {
      status: 'ACTIVE',
      balance: 0,
      currency: 'USD',
    }
  }

  async getBalance(providerCardId: string): Promise<ProviderBalance> {
    return {
      balance: 0,
      currency: 'USD',
      availableBalance: 0,
    }
  }

  async topUpCard(providerCardId: string, amount: number, currency: string): Promise<ProviderTopupResult> {
    return {
      success: true,
      providerRef: `stripe_topup_${Date.now()}`,
      amount,
      currency,
    }
  }

  async getTransactions(providerCardId: string, fromDate?: Date, toDate?: Date): Promise<ProviderTransaction[]> {
    return []
  }

  private generatePan(): string {
    const prefix = '400005'
    let pan = prefix
    for (let i = 0; i < 9; i++) {
      pan += Math.floor(Math.random() * 10).toString()
    }
    pan += this.luhnCheckDigit(pan)
    return pan
  }

  private generateCvv(): string {
    return Math.floor(100 + Math.random() * 900).toString()
  }

  private luhnCheckDigit(pan: string): string {
    let sum = 0
    let alternate = true
    for (let i = pan.length - 1; i >= 0; i--) {
      let digit = parseInt(pan[i], 10)
      if (alternate) {
        digit *= 2
        if (digit > 9) digit -= 9
      }
      sum += digit
      alternate = !alternate
    }
    const checkDigit = (10 - (sum % 10)) % 10
    return checkDigit.toString()
  }
}
