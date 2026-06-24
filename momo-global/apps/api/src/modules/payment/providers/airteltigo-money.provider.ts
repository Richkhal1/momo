import { Injectable, Optional } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'node:crypto'
import { BasePaymentProvider, HttpClient } from './base-provider'
import {
  PaymentProvider,
  CreatePaymentRequest,
  PaymentResponse,
  PaymentStatus,
  RefundResponse,
  WebhookResult,
  PaymentError,
} from '../interfaces'

interface AirtelAuthResponse {
  access_token: string
  expires_in: string
  token_type: string
}

interface AirtelPaymentResponse {
  data: {
    transactionId: string
    message: string
    status: 'SUCCESS' | 'PENDING' | 'FAILED'
    statusCode: string
    referenceId: string
  }
  status: string
}

interface AirtelTransactionStatus {
  data: {
    transactionId: string
    reference: string
    amount: number
    fee: number
    status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'NA'
    reason?: string
    transactionDate?: string
    utilityCode?: string
  }
  status: string
}

@Injectable()
export class AirtelTigoMoneyProvider extends BasePaymentProvider implements PaymentProvider {
  readonly providerName = 'AirtelTigo Money'
  readonly providerSlug = 'AIRTELTIGO_MONEY'

  private cachedToken: { token: string; expiresAt: number } | null = null

  constructor(
    configService: ConfigService,
    @Optional() httpClient?: HttpClient,
  ) {
    super(configService, 'AirtelTigo Money Provider', httpClient)
  }

  protected getBaseUrl(): string {
    return this.configService.get<string>('payment.airtelTigo.baseUrl', 'https://openapi.airtel.africa')
  }

  protected getCommonHeaders(): Record<string, string> {
    const clientId = this.configService.get<string>('payment.airtelTigo.clientId', '')
    return {
      'Content-Type': 'application/json',
      'X-Country': 'GHA',
      'X-Currency': 'GHS',
      'X-Client-Id': clientId,
    }
  }

  protected async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken()
    return { Authorization: `Bearer ${token}` }
  }

  async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    this.logger.log(`Creating AirtelTigo payment: ${request.reference}`)

    const reference = this.generateIdempotencyKey()
    const signature = this.generateSignature(JSON.stringify(request))

    const body = {
      reference,
      subscriber: {
        country: 'GHA',
        currency: request.currency || 'GHS',
        msisdn: request.phone.replace('+', ''),
      },
      transaction: {
        amount: this.parseAmount(request.amount),
        country: 'GHA',
        currency: request.currency || 'GHS',
        id: reference,
        reference: request.reference,
      },
      description: request.description || 'MoMoGlobal payment',
    }

    try {
      const response = await this.request<AirtelPaymentResponse>(
        'POST',
        '/merchant/v1/payments/',
        body,
        { 'X-Signature': signature, 'X-Reference-Id': reference },
      )

      const data = response.data

      return {
        success: data.status === 'SUCCESS' || data.status === 'PENDING',
        transactionId: data.transactionId,
        providerRef: data.referenceId || data.transactionId,
        status: this.mapStatus(data.status),
        message: data.message || 'AirtelTigo payment initiated',
      }
    } catch (error: any) {
      this.logger.error(`AirtelTigo payment creation failed: ${error.message}`)
      return {
        success: false,
        transactionId: '',
        providerRef: '',
        status: 'FAILED',
        message: error.message || 'Failed to initiate AirtelTigo payment',
      }
    }
  }

  async verifyPayment(providerRef: string): Promise<PaymentStatus> {
    this.logger.log(`Verifying AirtelTigo payment: ${providerRef}`)

    try {
      const response = await this.request<AirtelTransactionStatus>(
        'GET',
        `/merchant/v1/payments/${providerRef}`,
      )

      return {
        status: this.mapStatus(response.data.status),
        providerRef: response.data.transactionId,
        amount: response.data.amount,
        fee: response.data.fee,
        settledAt: response.data.transactionDate || null,
        failureReason: response.data.reason,
      }
    } catch (error: any) {
      return {
        status: 'FAILED',
        providerRef,
        failureReason: error.message,
      }
    }
  }

  async refundPayment(transactionId: string, amount?: number): Promise<RefundResponse> {
    this.logger.log(`Refunding AirtelTigo payment: ${transactionId}`)

    const reference = this.generateIdempotencyKey()

    const body: Record<string, unknown> = {
      reference,
      transactionId,
    }
    if (amount) body.amount = this.parseAmount(amount)

    try {
      const response = await this.request<{ data: { refundId: string; status: string } }>(
        'POST',
        '/merchant/v1/payments/refund',
        body,
        { 'X-Reference-Id': reference },
      )

      return {
        success: true,
        refundId: response.data.refundId,
        amount: amount || 0,
        status: this.mapRefundStatus(response.data.status),
        message: 'Refund initiated with AirtelTigo Money',
      }
    } catch (error: any) {
      return {
        success: false,
        refundId: '',
        amount: amount || 0,
        status: 'FAILED',
        message: error.message,
      }
    }
  }

  async checkStatus(reference: string): Promise<PaymentStatus> {
    const response = await this.request<AirtelTransactionStatus>(
      'GET',
      `/merchant/v1/payments/${reference}`,
    )

    return {
      status: this.mapStatus(response.data.status),
      providerRef: response.data.transactionId,
      amount: response.data.amount,
      fee: response.data.fee,
    }
  }

  async handleWebhook(payload: unknown, headers: Record<string, string>): Promise<WebhookResult> {
    const data = payload as Record<string, unknown>
    const transactionData = data?.data as Record<string, unknown> | undefined

    const signature = headers['x-signature'] || ''
    const expectedSignature = this.generateSignature(JSON.stringify(payload))
    const isValid = signature === expectedSignature

    if (!isValid) {
      this.logger.warn('AirtelTigo webhook with invalid signature received')
    }

    return {
      event: (data?.event as string) || 'payment.update',
      providerRef: (transactionData?.transactionId as string) || '',
      transactionId: (data?.reference as string) || (transactionData?.reference as string),
      status: this.mapWebhookStatus(transactionData?.status as string),
      amount: transactionData?.amount ? parseFloat(transactionData.amount as string) : undefined,
      raw: payload,
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.token
    }

    const apiKey = this.configService.get<string>('payment.airtelTigo.apiKey', '')
    const apiSecret = this.configService.get<string>('payment.airtelTigo.apiSecret', '')

    const body = {
      client_id: apiKey,
      client_secret: apiSecret,
      grant_type: 'client_credentials',
    }

    try {
      const response = await this.request<AirtelAuthResponse>(
        'POST',
        '/auth/oauth2/token',
        body,
        { 'Content-Type': 'application/x-www-form-urlencoded' },
      )

      this.cachedToken = {
        token: response.access_token,
        expiresAt: Date.now() + (parseInt(response.expires_in, 10) - 60) * 1000,
      }

      return this.cachedToken.token
    } catch (error: any) {
      throw new PaymentError('Failed to authenticate with AirtelTigo', 'AIRTELTIGO_MONEY', 'AUTH_ERROR', true)
    }
  }

  private generateSignature(data: string): string {
    const secret = this.configService.get<string>('payment.airtelTigo.apiSecret', '')
    return crypto.createHmac('sha256', secret).update(data).digest('hex')
  }

  private mapStatus(status: string): 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' {
    switch (status) {
      case 'SUCCESS':
        return 'SUCCESS'
      case 'FAILED':
        return 'FAILED'
      case 'NA':
        return 'EXPIRED'
      default:
        return 'PENDING'
    }
  }

  private mapRefundStatus(status: string): 'PENDING' | 'SUCCESS' | 'FAILED' {
    return status === 'SUCCESS' ? 'SUCCESS' : status === 'FAILED' ? 'FAILED' : 'PENDING'
  }

  private mapWebhookStatus(status: string): 'SUCCESS' | 'FAILED' {
    return status === 'SUCCESS' ? 'SUCCESS' : 'FAILED'
  }
}
