import { ConfigService } from '@nestjs/config'
import { TelecelCashProvider } from '../providers/telecel-cash.provider'
import { HttpClient } from '../providers/base-provider'
import { CreatePaymentRequest } from '../interfaces'

class MockHttpClient implements HttpClient {
  responses: Map<string, unknown> = new Map()
  requestCalls: { method: string; url: string; body?: unknown; headers?: Record<string, string> }[] = []

  setResponse(method: string, url: string, response: unknown): void {
    this.responses.set(`${method}:${url}`, response)
  }

  async request<T>(method: string, url: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    this.requestCalls.push({ method, url, body, headers })
    const key = `${method}:${url}`
    const response = this.responses.get(key)
    if (response === undefined) {
      throw new Error(`No mock response for ${key}`)
    }
    return response as T
  }
}

describe('TelecelCashProvider', () => {
  let provider: TelecelCashProvider
  let httpClient: MockHttpClient
  let configService: ConfigService

  beforeEach(() => {
    httpClient = new MockHttpClient()

    configService = new ConfigService({
      'payment.telecelCash.apiKey': 'test-api-key',
      'payment.telecelCash.apiSecret': 'test-api-secret',
      'payment.telecelCash.merchantId': 'test-merchant',
      'payment.telecelCash.environment': 'sandbox',
      'payment.telecelCash.baseUrl': 'https://sandbox.telecelcash.com',
      'payment.telecelCash.callbackUrl': 'https://api.momoglobal.com/webhook/telecel',
    })

    httpClient.setResponse('POST', 'https://sandbox.telecelcash.com/auth/token', {
      accessToken: 'test-token',
      expiresIn: 3600,
      tokenType: 'Bearer',
    })

    provider = new TelecelCashProvider(configService, httpClient)
  })

  const request: CreatePaymentRequest = {
    amount: 30,
    currency: 'GHS',
    phone: '+233501234567',
    reference: 'TEL-REF-001',
    description: 'Test payment',
  }

  describe('createPayment', () => {
    it('should initiate payment successfully', async () => {
      httpClient.setResponse('POST', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/mobile-money', {
        transactionId: 'tx-1',
        status: 'PENDING',
        reference: 'ref-1',
        message: 'Payment initiated',
      })

      const result = await provider.createPayment(request)

      expect(result.success).toBe(true)
      expect(result.status).toBe('PENDING')
    })

    it('should handle provider error', async () => {
      httpClient.setResponse('POST', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/mobile-money', (() => {
        throw new Error('Service unavailable')
      })())

      const result = await provider.createPayment(request)

      expect(result.success).toBe(false)
    })
  })

  describe('verifyPayment', () => {
    it('should verify successful payment', async () => {
      httpClient.setResponse('GET', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/pr-1/status', {
        status: 'SUCCESS',
        amount: 30,
        fee: 1.5,
        settledAt: '2026-06-22T10:00:00Z',
      })

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('SUCCESS')
      expect(result.amount).toBe(30)
      expect(result.fee).toBe(1.5)
    })

    it('should verify failed payment', async () => {
      httpClient.setResponse('GET', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/pr-1/status', (() => {
        throw new Error('Transaction not found')
      })())

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('FAILED')
    })
  })

  describe('refundPayment', () => {
    it('should initiate refund', async () => {
      httpClient.setResponse('POST', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/refund', {
        refundId: 'refund-1',
        status: 'PENDING',
      })

      const result = await provider.refundPayment('tx-1', 30)

      expect(result.success).toBe(true)
    })

    it('should handle refund failure', async () => {
      httpClient.setResponse('POST', 'https://sandbox.telecelcash.com/merchant/api/v1/payments/refund', (() => {
        throw new Error('Refund rejected')
      })())

      const result = await provider.refundPayment('tx-1', 30)

      expect(result.success).toBe(false)
    })
  })

  describe('checkStatus', () => {
    it('should return status', async () => {
      httpClient.setResponse('GET', 'https://sandbox.telecelcash.com/merchant/api/v1/transactions/ref-1/status', {
        status: 'SUCCESS',
        amount: 30,
      })

      const result = await provider.checkStatus('ref-1')

      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('handleWebhook', () => {
    it('should parse webhook', async () => {
      const payload = {
        event: 'payment.completed',
        transactionId: 'tx-1',
        transactionRef: 'TEL-ABC',
        status: 'SUCCESS',
        amount: '30.00',
      }

      const result = await provider.handleWebhook(payload, { 'x-signature': 'sig' })

      expect(result.providerRef).toBe('tx-1')
      expect(result.transactionId).toBe('TEL-ABC')
      expect(result.status).toBe('SUCCESS')
    })
  })
})
