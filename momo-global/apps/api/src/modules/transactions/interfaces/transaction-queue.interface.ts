import { TransactionType, TransactionStatus, FraudCheckType, FraudAction } from '@prisma/client'

export interface EnqueueTransactionDto {
  userId: string
  type: TransactionType
  amount: number
  currency: string
  reference: string
  description?: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  idempotencyKey?: string
  sourceIp?: string
  userAgent?: string
  deviceId?: string
  location?: GeoLocation
  walletId?: string
  counterpartyWalletId?: string
  providerRef?: string
}

export interface GeoLocation {
  country?: string
  city?: string
  latitude?: number
  longitude?: number
  timezone?: string
}

export interface TransactionJobData {
  transactionId: string
  userId: string
  reference: string
  type: TransactionType
  amount: number
  currency: string
  description?: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  idempotencyKey?: string
  sourceIp?: string
  userAgent?: string
  deviceId?: string
  location?: GeoLocation
  walletId?: string
  counterpartyWalletId?: string
  providerRef?: string
  attempt: number
  maxAttempts: number
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export interface FraudCheckResult {
  passed: boolean
  score: number
  action: FraudAction
  checks: FraudCheckItem[]
  overallReason?: string
}

export interface FraudCheckItem {
  ruleId: string
  ruleName: string
  checkType: FraudCheckType
  passed: boolean
  score: number
  action: FraudAction
  reason?: string
  details?: Record<string, unknown>
}

export interface BalanceVerificationResult {
  sufficient: boolean
  availableBalance: number
  requiredAmount: number
  holdAmount: number
  wouldExceedDailyLimit: boolean
  wouldExceedMonthlyLimit: boolean
  dailyRemaining: number
  monthlyRemaining: number
}

export interface WebhookPayload {
  event: string
  transactionId: string
  reference: string
  type: TransactionType
  status: TransactionStatus
  amount: number
  currency: string
  feeAmount: number
  description?: string
  providerRef?: string
  metadata?: Record<string, unknown>
  timestamp: string
}

export interface QueueJobResult {
  success: boolean
  error?: string
  transactionId: string
  attempt: number
  nextRetryDelay?: number
}
