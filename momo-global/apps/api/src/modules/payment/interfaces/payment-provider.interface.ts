export interface PaymentProvider {
  readonly providerName: string
  readonly providerSlug: string
  createPayment(request: CreatePaymentRequest): Promise<PaymentResponse>
  verifyPayment(providerRef: string): Promise<PaymentStatus>
  refundPayment(transactionId: string, amount?: number): Promise<RefundResponse>
  checkStatus(reference: string): Promise<PaymentStatus>
  handleWebhook(payload: unknown, headers: Record<string, string>): Promise<WebhookResult>
}

export interface CreatePaymentRequest {
  amount: number
  currency: string
  phone: string
  network?: string
  reference: string
  description?: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
}

export interface PaymentResponse {
  success: boolean
  transactionId: string
  providerRef: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED'
  message?: string
  checkoutUrl?: string
  fee?: number
}

export interface PaymentStatus {
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED'
  providerRef: string
  amount?: number
  fee?: number
  settledAt?: Date | string | null
  failureReason?: string
}

export interface RefundResponse {
  success: boolean
  refundId: string
  amount: number
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED'
  message?: string
}

export interface WebhookResult {
  event: string
  providerRef: string
  transactionId?: string
  status: 'SUCCESS' | 'FAILED'
  amount?: number
  raw: unknown
}

export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
    public readonly providerCode?: string,
    public readonly retryable: boolean = false,
  ) {
    super(message)
    this.name = 'PaymentError'
  }
}
