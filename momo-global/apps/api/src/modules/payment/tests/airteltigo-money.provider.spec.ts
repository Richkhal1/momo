import { ConfigService } from '@nestjs/config'
import { AirtelTigoMoneyProvider } from '../providers/airteltigo-money.provider'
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

describe('AirtelTigoMoneyProvider', () => {
  let provider: AirtelTigoMoneyProvider
  let httpClient: MockHttpClient
  let configService: ConfigService

  beforeEach(() => {
    httpClient = new MockHttpClient()

    configService = new ConfigService({
      'payment.airtelTigo.apiKey': 'test-api-key',
      'payment.airtelTigo.apiSecret': 'test-api-secret',
      'payment.airtelTigo.clientId': 'test-client-id',
      'payment.airtelTigo.environment': 'sandbox',
      'payment.airtelTigo.baseUrl': 'https://openapi.airtel.africa',
    })

    httpClient.setResponse('POST', 'https://openapi.airtel.africa/auth/oauth2/token', {
      access_token: 'test-token',
      expires_in: '3600',
      token_type: 'Bearer',
    })

    provider = new AirtelTigoMoneyProvider(configService, httpClient)
  })

  const request: CreatePaymentRequest = {
    amount: 20,
    currency: 'GHS',
    phone: '+233501234567',
    reference: 'AIR-REF-001',
    description: 'Test payment',
  }

  describe('createPayment', () => {
    it('should initiate payment successfully', async () => {
      httpClient.setResponse('POST', 'https://openapi.airtel.africa/merchant/v1/payments/', {
        data: {
          transactionId: 'tx-1',
          message: 'Payment initiated',
          status: 'PENDING',
          statusCode: '200',
          referenceId: 'ref-1',
        },
        status: '200',
      })

      const result = await provider.createPayment(request)

      expect(result.success).toBe(true)
      expect(result.status).toBe('PENDING')
      expect(result.providerRef).toBe('ref-1')
    })

    it('should handle provider error', async () => {
      httpClient.setResponse('POST', 'https://openapi.airtel.africa/merchant/v1/payments/', (() => {
        throw new Error('Provider rejected')
      })())

      const result = await provider.createPayment(request)

      expect(result.success).toBe(false)
      expect(result.status).toBe('FAILED')
    })
  })

  describe('verifyPayment', () => {
    it('should verify successful payment', async () => {
      httpClient.setResponse('GET', 'https://openapi.airtel.africa/merchant/v1/payments/pr-1', {
        data: {
          transactionId: 'tx-1',
          reference: 'ref-1',
          amount: 20,
          fee: 1,
          status: 'SUCCESS',
          transactionDate: '2026-06-22T10:00:00Z',
        },
        status: '200',
      })

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('SUCCESS')
      expect(result.amount).toBe(20)
      expect(result.fee).toBe(1)
    })

    it('should verify failed payment', async () => {
      httpClient.setResponse('GET', 'https://openapi.airtel.africa/merchant/v1/payments/pr-1', (() => {
        throw new Error('Not found')
      })())

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('FAILED')
    })
  })

  describe('refundPayment', () => {
    it('should initiate refund', async () => {
      httpClient.setResponse('POST', 'https://openapi.airtel.africa/merchant/v1/payments/refund', {
        data: {
          refundId: 'refund-1',
          status: 'PENDING',
        },
      })

      const result = await provider.refundPayment('tx-1', 20)

      expect(result.success).toBe(true)
      expect(result.refundId).toBe('refund-1')
    })
  })

  describe('checkStatus', () => {
    it('should return payment status', async () => {
      httpClient.setResponse('GET', 'https://openapi.airtel.africa/merchant/v1/payments/ref-1', {
        data: {
          transactionId: 'tx-1',
          reference: 'ref-1',
          amount: 20,
          fee: 1,
          status: 'SUCCESS',
        },
        status: '200',
      })

      const result = await provider.checkStatus('ref-1')

      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('handleWebhook', () => {
    it('should parse webhook payload', async () => {
      const payload = {
        event: 'payment.update',
        reference: 'AIR-ABC',
        data: {
          transactionId: 'tx-1',
          reference: 'ref-1',
          status: 'SUCCESS',
          amount: '20.00',
        },
      }

      const result = await provider.handleWebhook(payload, { 'x-signature': 'sig' })

      expect(result.event).toBe('payment.update')
      expect(result.providerRef).toBe('tx-1')
      expect(result.transactionId).toBe('AIR-ABC')
      expect(result.status).toBe('SUCCESS')
    })
  })
})
