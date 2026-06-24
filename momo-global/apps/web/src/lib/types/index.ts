export interface JwtPayload {
  sub: string
  email: string
  phone: string
  roles: string[]
  kycTier: KycTier
}

export type KycTier = 'UNVERIFIED' | 'BASIC' | 'VERIFIED' | 'PREMIUM'

export interface AuthResult {
  user: {
    id: string
    email: string | null
    phone: string
    firstName: string
    lastName: string
    kycTier: KycTier
    isTwoFactorEnabled: boolean
    isAdmin: boolean
  }
  tokens: TokenPair
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REVERSED' | 'EXPIRED'
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'CARD_TOPUP' | 'SUBSCRIPTION_PAYMENT' | 'REFERRAL_REWARD' | 'REFUND' | 'FEE' | 'REVERSAL'
export type EntryType = 'DEBIT' | 'CREDIT'
export type CardStatus = 'ACTIVE' | 'INACTIVE' | 'FROZEN' | 'CLOSED' | 'EXPIRED' | 'PENDING'
export type CardType = 'SINGLE_USE' | 'REUSABLE' | 'SUBSCRIPTION'
export type CardBrand = 'VISA' | 'MASTERCARD'
export type CardProviderName = 'STRIPE' | 'MARQETA'
export type CardTransactionType = 'PURCHASE' | 'REFUND' | 'FEE' | 'TOPUP' | 'WITHDRAWAL' | 'REVERSAL'
export type PaymentProvider = 'MTN_MOMO' | 'TELECEL_CASH' | 'AIRTELTIGO_MONEY'
export type DestinationType = 'MOMO' | 'BANK'
export type NotificationChannel = 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH'
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_ON_CUSTOMER' | 'RESOLVED' | 'CLOSED'
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
export type ReferralStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'REWARDED'
export type PayoutStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
export type FraudSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type OtpPurpose = 'PHONE_VERIFICATION' | 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' | 'LOGIN' | 'TRANSACTION_CONFIRM' | 'PAN_REVEAL' | 'CVV_REVEAL'

export interface User {
  id: string
  email: string | null
  phone: string
  firstName: string
  lastName: string
  kycTier: KycTier
  isTwoFactorEnabled: boolean
  isAdmin: boolean
  isActive: boolean
  emailVerifiedAt: string | null
  phoneVerifiedAt: string | null
  createdAt: string
}

export interface Wallet {
  id: string
  userId: string
  balance: number
  holdBalance: number
  availableBalance: number
  currency: string
  dailyLimit: number
  monthlyLimit: number
  isActive: boolean
}

export interface Transaction {
  id: string
  userId: string
  type: TransactionType
  status: TransactionStatus
  amount: number
  feeAmount: number
  currency: string
  reference: string
  description: string | null
  providerRef: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface LedgerEntry {
  id: string
  walletId: string
  transactionId: string
  entryType: EntryType
  type: TransactionType
  amount: number
  balanceBefore: number
  balanceAfter: number
  reference: string
  description: string | null
  createdAt: string
}

export interface VirtualCard {
  id: string
  userId: string
  provider: CardProviderName
  providerCardId: string
  maskedPan: string
  cardType: CardType
  brand: CardBrand
  currency: string
  status: CardStatus
  balance: number
  spendingLimit: number | null
  monthlyLimit: number | null
  name: string | null
  expiresAt: string
  issuedAt: string
  closedAt: string | null
  lastFour: string
}

export interface CardTransaction {
  id: string
  cardId: string
  type: CardTransactionType
  amount: number
  currency: string
  merchantName: string | null
  merchantCategory: string | null
  status: string
  description: string | null
  createdAt: string
}

export interface PaymentRequest {
  id: string
  provider: PaymentProvider
  amount: number
  currency: string
  phone: string
  status: string
  providerRef: string | null
  reference: string
  createdAt: string
}

export interface ReferralLink {
  id: string
  userId: string
  code: string
  url: string
  label: string | null
  isActive: boolean
  clickCount: number
  conversionCount: number
  createdAt: string
}

export interface Referral {
  id: string
  referrerId: string
  referredId: string
  status: ReferralStatus
  rewardAmount: number
  createdAt: string
}

export interface ReferralPayout {
  id: string
  userId: string
  amount: number
  status: PayoutStatus
  createdAt: string
}

export interface ReferralStats {
  totalReferrals: number
  activeReferrals: number
  totalEarnings: number
  pendingPayouts: number
  referralCode: string
  referralUrl: string
}

export interface LeaderboardEntry {
  userId: string
  firstName: string
  lastName: string
  referralCount: number
  earnings: number
  rank: number
}

export interface AnalyticsEvent {
  event: string
  category: string
  label?: string
  value?: number
  properties?: Record<string, unknown>
  sessionId?: string
}

export interface MetricDataPoint {
  period: string
  value: number
  count: number
}

export interface MetricResponse {
  metric: string
  dimension: string
  granularity: string
  data: MetricDataPoint[]
}

export interface MetricSummary {
  metric: string
  today: number
  yesterday: number
  totalValue: number
  totalCount: number
}

export interface RetentionCohort {
  cohortDate: string
  totalUsers: number
  [key: string]: unknown
}

export interface RevenueSummary {
  totalRevenue: number
  totalVolume: number
  totalTransactions: number
  breakdown: RevenueBreakdownItem[]
}

export interface RevenueBreakdownItem {
  type: string
  revenue: number
  volume: number
  count: number
  percentage: number
}

export interface SupportTicket {
  id: string
  userId: string
  subject: string
  status: TicketStatus
  priority: TicketPriority
  createdAt: string
  updatedAt: string
}

export interface SupportTicketMessage {
  id: string
  ticketId: string
  senderId: string
  message: string
  attachments: unknown[]
  createdAt: string
}

export interface AdminUser {
  id: string
  email: string | null
  phone: string
  firstName: string
  lastName: string
  kycTier: KycTier
  isActive: boolean
  isTwoFactorEnabled: boolean
  emailVerifiedAt: string | null
  phoneVerifiedAt: string | null
  createdAt: string
  _count?: {
    transactions: number
    virtualCards: number
    referrals: number
  }
}

export interface AdminMetric {
  label: string
  value: number
  change: number
  trend: 'up' | 'down' | 'stable'
}

export interface AdminDashboard {
  metrics: AdminMetric[]
  revenue: { date: string; revenue: number }[]
  health: {
    status: string
    uptime: number
    lastHour: Record<string, unknown>
    users: { active: number; total: number }
  }
}

export interface Session {
  id: string
  deviceName: string | null
  deviceType: string | null
  os: string | null
  osVersion: string | null
  appVersion: string | null
  isActive: boolean
  createdAt: string
  lastActivityAt: string
  revokedAt: string | null
  revocationReason: string | null
}

export interface Device {
  id: string
  deviceId: string
  deviceType: string
  deviceName: string | null
  os: string | null
  isTrusted: boolean
  lastUsedAt: string
  createdAt: string
}

export interface FraudFlag {
  id: string
  userId: string
  severity: FraudSeverity
  reason: string
  resolvedAt: string | null
  resolution: string | null
  createdAt: string
}

export interface SystemSetting {
  key: string
  value: unknown
  group: string
  description: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ApiError {
  message: string
  statusCode: number
  error?: string
}
