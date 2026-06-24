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

interface TelecelAuthResponse {
  accessToken: string
  expiresIn: number
  tokenType: string
}

interface TelecelPaymentResponse {
  transactionId: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  message?: string
  reference?: string
}

interface TelecelTransactionStatus {
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  amount?: number
  fee?: number
  settledAt?: string
  reason?: string
}

@Injectable()
export class TelecelCashProvider extends BasePaymentProvider implements PaymentProvider {
  readonly providerName = 'Telecel Cash'
  readonly providerSlug = 'TELECEL_CASH'

  private cachedToken: { token: string; expiresAt: number } | null = null

  constructor(
    configService: ConfigService,
    @Optional() httpClient?: HttpClient,
  ) {
    super(configService, 'Telecel Cash Provider', httpClient)
  }

  protected getBaseUrl(): string {
    return this.configService.get<string>('payment.telecelCash.baseUrl', 'https://sandbox.telecelcash.com')
  }

  protected getCommonHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }
  }

  protected async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken()
    return { Authorization: `Bearer ${token}` }
  }

  async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    this.logger.log(`Creating Telecel Cash payment: ${request.reference}`)

    const merchantId = this.configService.get<string>('payment.telecelCash.merchantId', '')
    const callbackUrl = request.callbackUrl || this.configService.get<string>('payment.telecelCash.callbackUrl', '')

    const body = {
      merchantId,
      transactionRef: request.reference,
      amount: this.parseAmount(request.amount),
      currency: request.currency || 'GHS',
      customerMsisdn: request.phone.replace('+', ''),
      description: request.description || 'MoMoGlobal payment',
      callbackUrl,
      network: request.network || 'TELECEL',
    }

    try {
      const response = await this.request<TelecelPaymentResponse>(
        'POST',
        '/merchant/api/v1/payments/mobile-money',
        body,
      )

      return {
        success: true,
        transactionId: response.transactionId,
        providerRef: response.reference || response.transactionId,
        status: this.mapStatus(response.status),
        message: response.message || 'Telecel Cash payment initiated',
      }
    } catch (error: any) {
      this.logger.error(`Telecel Cash payment creation failed: ${error.message}`)
      return {
        success: false,
        transactionId: '',
        providerRef: '',
        status: 'FAILED',
        message: error.message || 'Failed to initiate Telecel Cash payment',
      }
    }
  }

  async verifyPayment(providerRef: string): Promise<PaymentStatus> {
    this.logger.log(`Verifying Telecel Cash payment: ${providerRef}`)

    try {
      const signature = this.generateSignature(providerRef)

      const response = await this.request<TelecelTransactionStatus>(
        'GET',
        `/merchant/api/v1/payments/${providerRef}/status`,
        undefined,
        { 'X-Signature': signature },
      )

      return {
        status: this.mapStatus(response.status),
        providerRef,
        amount: response.amount,
        fee: response.fee,
        settledAt: response.settledAt || null,
        failureReason: response.reason,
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
    this.logger.log(`Refunding Telecel Cash payment: ${transactionId}`)

    const merchantId = this.configService.get<string>('payment.telecelCash.merchantId', '')

    const body: Record<string, unknown> = {
      merchantId,
      originalTransactionId: transactionId,
    }
    if (amount) body.amount = this.parseAmount(amount)

    try {
      const response = await this.request<{ refundId: string; status: string }>(
        'POST',
        '/merchant/api/v1/payments/refund',
        body,
      )

      return {
        success: true,
        refundId: response.refundId,
        amount: amount || 0,
        status: this.mapRefundStatus(response.status),
        message: 'Refund initiated with Telecel Cash',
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
    const response = await this.request<TelecelTransactionStatus>(
      'GET',
      `/merchant/api/v1/transactions/${reference}/status`,
    )

    return {
      status: this.mapStatus(response.status),
      providerRef: reference,
      amount: response.amount,
      fee: response.fee,
    }
  }

  async handleWebhook(payload: unknown, headers: Record<string, string>): Promise<WebhookResult> {
    const data = payload as Record<string, unknown>

    const signature = headers['x-signature'] || ''
    const expectedSignature = this.generateSignature(JSON.stringify(payload))
    const isValid = signature === expectedSignature

    if (!isValid) {
      this.logger.warn('Telecel Cash webhook with invalid signature received')
    }

    return {
      event: (data?.event as string) || 'payment.completed',
      providerRef: (data?.transactionId as string) || '',
      transactionId: data?.transactionRef as string,
      status: data?.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      amount: data?.amount ? parseFloat(data.amount as string) : undefined,
      raw: payload,
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.token
    }

    const apiKey = this.configService.get<string>('payment.telecelCash.apiKey', '')
    const apiSecret = this.configService.get<string>('payment.telecelCash.apiSecret', '')

    const body = {
      apiKey,
      apiSecret,
      grantType: 'client_credentials',
    }

    try {
      const response = await this.request<TelecelAuthResponse>('POST', '/auth/token', body)

      this.cachedToken = {
        token: response.accessToken,
        expiresAt: Date.now() + (response.expiresIn - 60) * 1000,
      }

      return this.cachedToken.token
    } catch (error: any) {
      throw new PaymentError('Failed to authenticate with Telecel Cash', 'TELECEL_CASH', 'AUTH_ERROR', true)
    }
  }

  private generateSignature(data: string): string {
    const secret = this.configService.get<string>('payment.telecelCash.apiSecret', '')
    return crypto.createHmac('sha256', secret).update(data).digest('hex')
  }

  private mapStatus(status: string): 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' {
    switch (status) {
      case 'SUCCESS':
        return 'SUCCESS'
      case 'FAILED':
        return 'FAILED'
      case 'EXPIRED':
        return 'EXPIRED'
      default:
        return 'PENDING'
    }
  }

  private mapRefundStatus(status: string): 'PENDING' | 'SUCCESS' | 'FAILED' {
    switch (status) {
      case 'SUCCESS':
        return 'SUCCESS'
      case 'FAILED':
        return 'FAILED'
      default:
        return 'PENDING'
    }
  }
}
