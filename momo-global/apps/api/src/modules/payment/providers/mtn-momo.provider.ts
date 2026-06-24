import { Injectable, Logger, Optional } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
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

interface MtnTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface MtnAccountHolderResponse {
  result: boolean
  reason?: string
}

interface MtnRequestToPayResponse {
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED'
  financialTransactionId?: string
  externalId?: string
  amount?: string
  currency?: string
  payer?: { partyIdType: string; partyId: string }
  payerMessage?: string
  payeeNote?: string
  statusReason?: { message: string; code?: string }
  referenceId?: string
}

@Injectable()
export class MtnMomoProvider extends BasePaymentProvider implements PaymentProvider {
  readonly providerName = 'MTN MoMo'
  readonly providerSlug = 'MTN_MOMO'

  private cachedToken: { token: string; expiresAt: number } | null = null

  constructor(
    configService: ConfigService,
    @Optional() httpClient?: HttpClient,
  ) {
    super(configService, 'MTN MoMo Provider', httpClient)
  }

  protected getBaseUrl(): string {
    return this.configService.get<string>('payment.mtnMomo.baseUrl', 'https://sandbox.mtnmomo.com')
  }

  protected getCommonHeaders(): Record<string, string> {
    return {
      'X-Reference-Id': this.generateIdempotencyKey(),
      'X-Target-Environment': this.configService.get<string>('payment.mtnMomo.environment', 'sandbox'),
      'Ocp-Apim-Subscription-Key': this.configService.get<string>('payment.mtnMomo.subscriptionKey', ''),
    }
  }

  protected async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken()
    return { Authorization: `Bearer ${token}` }
  }

  async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    this.logger.log(`Creating MTN MoMo payment: ${request.reference} — GHS ${request.amount}`)

    const referenceId = this.generateIdempotencyKey()
    const callbackUrl = request.callbackUrl || this.configService.get<string>('payment.mtnMomo.callbackHost')

    const body = {
      amount: this.parseAmount(request.amount),
      currency: request.currency || 'EUR',
      externalId: request.reference,
      payer: {
        partyIdType: 'MSISDN',
        partyId: request.phone.replace('+', ''),
      },
      payerMessage: request.description || 'MoMoGlobal payment',
      payeeNote: 'Thank you for using MoMoGlobal',
    }

    const headers: Record<string, string> = {
      'X-Reference-Id': referenceId,
    }
    if (callbackUrl) {
      headers['X-Callback-Url'] = callbackUrl
    }

    const extraHeaders: Record<string, string> = {}
    if (callbackUrl) extraHeaders['X-Callback-Url'] = callbackUrl
    if (referenceId) extraHeaders['X-Reference-Id'] = referenceId

    try {
      await this.request('POST', '/collection/v1_0/requesttopay', body, {
        'X-Reference-Id': referenceId,
        ...(callbackUrl ? { 'X-Callback-Url': callbackUrl } : {}),
      })

      return {
        success: true,
        transactionId: referenceId,
        providerRef: referenceId,
        status: 'PENDING',
        message: 'Payment request sent to MTN MoMo',
      }
    } catch (error: any) {
      this.logger.error(`MTN MoMo payment creation failed: ${error.message}`)
      return {
        success: false,
        transactionId: referenceId,
        providerRef: referenceId,
        status: 'FAILED',
        message: error.message || 'Failed to initiate MTN MoMo payment',
      }
    }
  }

  async verifyPayment(providerRef: string): Promise<PaymentStatus> {
    this.logger.log(`Verifying MTN MoMo payment: ${providerRef}`)

    try {
      const result = await this.request<MtnRequestToPayResponse>(
        'GET',
        `/collection/v1_0/requesttopay/${providerRef}`,
      )

      return {
        status: this.mapMtnStatus(result.status),
        providerRef: result.financialTransactionId || providerRef,
        amount: result.amount ? parseFloat(result.amount) : undefined,
        fee: undefined,
        settledAt: result.status === 'SUCCESSFUL' ? new Date().toISOString() : null,
        failureReason: result.statusReason?.message,
      }
    } catch (error: any) {
      this.logger.error(`MTN MoMo verification failed: ${error.message}`)
      return {
        status: 'FAILED',
        providerRef,
        failureReason: error.message,
      }
    }
  }

  async refundPayment(transactionId: string, amount?: number): Promise<RefundResponse> {
    this.logger.log(`Refunding MTN MoMo payment: ${transactionId}`)

    const referenceId = this.generateIdempotencyKey()
    const externalId = `REF-${transactionId}`

    try {
      const body: Record<string, unknown> = {
        amount: amount ? this.parseAmount(amount) : '',
        currency: 'EUR',
        externalId,
        payerMessage: 'Refund',
        payeeNote: 'Refund processed',
      }

      await this.request('POST', '/collection/v1_0/requesttopay', body, {
        'X-Reference-Id': referenceId,
      })

      return {
        success: true,
        refundId: referenceId,
        amount: amount || 0,
        status: 'PENDING',
        message: 'Refund initiated with MTN MoMo',
      }
    } catch (error: any) {
      this.logger.error(`MTN MoMo refund failed: ${error.message}`)
      return {
        success: false,
        refundId: referenceId,
        amount: amount || 0,
        status: 'FAILED',
        message: error.message,
      }
    }
  }

  async checkStatus(reference: string): Promise<PaymentStatus> {
    const response = await this.request<MtnRequestToPayResponse>(
      'GET',
      `/collection/v1_0/requesttopay/${reference}`,
    )

    return {
      status: this.mapMtnStatus(response.status),
      providerRef: response.financialTransactionId || reference,
      amount: response.amount ? parseFloat(response.amount) : undefined,
    }
  }

  async handleWebhook(payload: unknown, headers: Record<string, string>): Promise<WebhookResult> {
    const data = payload as Record<string, unknown>

    this.logger.log(`MTN MoMo webhook received`)

    return {
      event: (data?.event as string) || 'payment.notification',
      providerRef: (data?.referenceId as string) || (headers['x-reference-id'] as string) || '',
      transactionId: data?.externalId as string,
      status: this.mapWebhookStatus(data?.status as string),
      amount: data?.amount ? parseFloat(data.amount as string) : undefined,
      raw: payload,
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.token
    }

    const apiKey = this.configService.get<string>('payment.mtnMomo.apiKey', '')
    const apiSecret = this.configService.get<string>('payment.mtnMomo.apiSecret', '')
    const subscriptionKey = this.configService.get<string>('payment.mtnMomo.subscriptionKey', '')

    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')

    try {
      const response = await this.request<MtnTokenResponse>(
        'POST',
        '/collection/token/',
        undefined,
        {
          Authorization: `Basic ${credentials}`,
          'Ocp-Apim-Subscription-Key': subscriptionKey,
          'Content-Type': 'application/json',
        },
      )

      this.cachedToken = {
        token: response.access_token,
        expiresAt: Date.now() + (response.expires_in - 60) * 1000,
      }

      return this.cachedToken.token
    } catch (error: any) {
      throw new PaymentError('Failed to authenticate with MTN MoMo', 'MTN_MOMO', 'AUTH_ERROR', true)
    }
  }

  private mapMtnStatus(status: string): 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' {
    switch (status) {
      case 'SUCCESSFUL':
        return 'SUCCESS'
      case 'FAILED':
        return 'FAILED'
      default:
        return 'PENDING'
    }
  }

  private mapWebhookStatus(status: string): 'SUCCESS' | 'FAILED' {
    return status === 'SUCCESSFUL' ? 'SUCCESS' : 'FAILED'
  }
}
