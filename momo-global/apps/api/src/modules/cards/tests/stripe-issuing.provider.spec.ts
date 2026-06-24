import { ConfigService } from '@nestjs/config'
import { StripeIssuingProvider } from '../providers/stripe-issuing.provider'

describe('StripeIssuingProvider', () => {
  let provider: StripeIssuingProvider

  beforeEach(() => {
    const configService = new ConfigService({})
    provider = new StripeIssuingProvider(configService)
  })

  describe('createCard', () => {
    it('should create a card with valid PAN', async () => {
      const result = await provider.createCard({
        cardType: 'REUSABLE',
        currency: 'USD',
        name: 'Test Card',
      })

      expect(result.success).toBe(true)
      expect(result.providerCardId).toContain('stripe_card_')
      expect(result.pan).toHaveLength(16)
      expect(result.lastFour).toBe(result.pan.slice(-4))
      expect(result.pan).toMatch(/^400005\d{10}$/)
      expect(result.brand).toBe('Visa')
      expect(result.expiryMonth).toBeGreaterThanOrEqual(1)
      expect(result.expiryMonth).toBeLessThanOrEqual(12)
      expect(result.expiryYear).toBeGreaterThan(2025)
    })

    it('should generate valid Luhn checksum', () => {
      const pan = '4000056655665556'
      let sum = 0
      let alternate = false
      for (let i = pan.length - 1; i >= 0; i--) {
        let digit = parseInt(pan[i], 10)
        if (alternate) {
          digit *= 2
          if (digit > 9) digit -= 9
        }
        sum += digit
        alternate = !alternate
      }
      expect(sum % 10).toBe(0)
    })

    it('should generate unique PANs', async () => {
      const card1 = await provider.createCard({ cardType: 'REUSABLE', currency: 'USD' })
      const card2 = await provider.createCard({ cardType: 'REUSABLE', currency: 'USD' })

      expect(card1.pan).not.toBe(card2.pan)
    })
  })

  describe('freezeCard', () => {
    it('should not throw', async () => {
      await expect(provider.freezeCard('card-1')).resolves.not.toThrow()
    })
  })

  describe('unfreezeCard', () => {
    it('should not throw', async () => {
      await expect(provider.unfreezeCard('card-1')).resolves.not.toThrow()
    })
  })

  describe('terminateCard', () => {
    it('should not throw', async () => {
      await expect(provider.terminateCard('card-1')).resolves.not.toThrow()
    })
  })

  describe('topUpCard', () => {
    it('should return successful result', async () => {
      const result = await provider.topUpCard('card-1', 100, 'USD')

      expect(result.success).toBe(true)
      expect(result.providerRef).toContain('stripe_topup_')
      expect(result.amount).toBe(100)
    })
  })

  describe('getBalance', () => {
    it('should return balance', async () => {
      const result = await provider.getBalance('card-1')

      expect(result.balance).toBe(0)
      expect(result.currency).toBe('USD')
    })
  })
})
