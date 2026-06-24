import { CardType } from '@prisma/client'

export interface CardProvider {
  readonly providerName: string
  readonly providerSlug: string
  createCard(request: CreateCardRequest): Promise<CreateCardResult>
  freezeCard(providerCardId: string): Promise<void>
  unfreezeCard(providerCardId: string): Promise<void>
  terminateCard(providerCardId: string): Promise<void>
  getCardStatus(providerCardId: string): Promise<ProviderCardStatus>
  getBalance(providerCardId: string): Promise<ProviderBalance>
  topUpCard(providerCardId: string, amount: number, currency: string): Promise<ProviderTopupResult>
  getTransactions(providerCardId: string, fromDate?: Date, toDate?: Date): Promise<ProviderTransaction[]>
}

export interface CreateCardRequest {
  cardType: CardType
  currency: string
  name?: string
  spendingLimit?: number
  monthlyLimit?: number
  metadata?: Record<string, unknown>
}

export interface CreateCardResult {
  success: boolean
  providerCardId: string
  pan: string
  cvv: string
  expiryMonth: number
  expiryYear: number
  brand: string
  lastFour: string
  message?: string
}

export interface ProviderCardStatus {
  status: 'ACTIVE' | 'FROZEN' | 'CLOSED' | 'EXPIRED'
  balance: number
  currency: string
}

export interface ProviderBalance {
  balance: number
  currency: string
  availableBalance: number
}

export interface ProviderTopupResult {
  success: boolean
  providerRef: string
  amount: number
  currency: string
  fee?: number
  message?: string
}

export interface ProviderTransaction {
  id: string
  amount: number
  currency: string
  type: 'PURCHASE' | 'REFUND' | 'FEE' | 'TOPUP' | 'WITHDRAWAL'
  status: string
  merchant?: string
  merchantCategory?: string
  description?: string
  transactionDate: Date
  runningBalance?: number
}

export class CardError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly retryable: boolean = false,
  ) {
    super(message)
    this.name = 'CardError'
  }
}
