import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { MtnMomoProvider } from '../providers/mtn-momo.provider'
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

describe('MtnMomoProvider', () => {
  let provider: MtnMomoProvider
  let httpClient: MockHttpClient
  let configService: ConfigService

  beforeEach(async () => {
    httpClient = new MockHttpClient()

    configService = new ConfigService({
      'payment.mtnMomo.apiKey': 'test-api-key',
      'payment.mtnMomo.apiSecret': 'test-api-secret',
      'payment.mtnMomo.subscriptionKey': 'test-sub-key',
      'payment.mtnMomo.environment': 'sandbox',
      'payment.mtnMomo.baseUrl': 'https://sandbox.mtnmomo.com',
      'payment.mtnMomo.callbackHost': 'https://api.momoglobal.com/webhook/mtn',
    })

    httpClient.setResponse('POST', 'https://sandbox.mtnmomo.com/collection/token/', {
      access_token: 'test-access-token',
      token_type: 'Bearer',
      expires_in: 3600,
    })

    provider = new MtnMomoProvider(configService, httpClient)
  })

  afterEach(() => jest.clearAllMocks())

  describe('createPayment', () => {
    const request: CreatePaymentRequest = {
      amount: 50,
      currency: 'EUR',
      phone: '+233501234567',
      reference: 'MTN-REF-001',
      description: 'Test payment',
      callbackUrl: 'https://api.momoglobal.com/webhook/mtn',
    }

    it('should create payment successfully', async () => {
      httpClient.setResponse('POST', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay', undefined)

      const result = await provider.createPayment(request)

      expect(result.success).toBe(true)
      expect(result.status).toBe('PENDING')
      expect(result.providerRef).toBeDefined()
    })

    it('should handle provider error gracefully', async () => {
      httpClient.setResponse('POST', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay', (() => {
        throw new Error('Provider rejected')
      })())

      const result = await provider.createPayment(request)

      expect(result.success).toBe(false)
      expect(result.status).toBe('FAILED')
    })
  })

  describe('verifyPayment', () => {
    it('should verify successful payment', async () => {
      httpClient.setResponse('GET', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay/pr-1', {
        status: 'SUCCESSFUL',
        financialTransactionId: 'ft-1',
        amount: '50.00',
      })

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('SUCCESS')
      expect(result.amount).toBe(50)
    })

    it('should verify failed payment', async () => {
      httpClient.setResponse('GET', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay/pr-1', {
        status: 'FAILED',
        financialTransactionId: 'ft-1',
        statusReason: { message: 'Insufficient funds' },
      })

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('FAILED')
      expect(result.failureReason).toBe('Insufficient funds')
    })

    it('should handle network error', async () => {
      httpClient.setResponse('GET', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay/pr-1', (() => {
        throw new Error('Connection refused')
      })())

      const result = await provider.verifyPayment('pr-1')

      expect(result.status).toBe('FAILED')
    })
  })

  describe('refundPayment', () => {
    it('should initiate refund', async () => {
      httpClient.setResponse('POST', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay', undefined)

      const result = await provider.refundPayment('tx-1', 50)

      expect(result.success).toBe(true)
      expect(result.status).toBe('PENDING')
    })

    it('should handle refund failure', async () => {
      httpClient.setResponse('POST', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay', (() => {
        throw new Error('Refund not supported')
      })())

      const result = await provider.refundPayment('tx-1', 50)

      expect(result.success).toBe(false)
    })
  })

  describe('checkStatus', () => {
    it('should return payment status', async () => {
      httpClient.setResponse('GET', 'https://sandbox.mtnmomo.com/collection/v1_0/requesttopay/ref-1', {
        status: 'SUCCESSFUL',
        financialTransactionId: 'ft-1',
        amount: '50.00',
      })

      const result = await provider.checkStatus('ref-1')

      expect(result.status).toBe('SUCCESS')
    })
  })

  describe('handleWebhook', () => {
    it('should parse webhook payload', async () => {
      const payload = {
        event: 'payment.notification',
        referenceId: 'ref-1',
        externalId: 'MTN-ABC',
        status: 'SUCCESSFUL',
        amount: '50.00',
      }

      const result = await provider.handleWebhook(payload, {})

      expect(result.event).toBe('payment.notification')
      expect(result.providerRef).toBe('ref-1')
      expect(result.transactionId).toBe('MTN-ABC')
      expect(result.status).toBe('SUCCESS')
    })
  })
})
