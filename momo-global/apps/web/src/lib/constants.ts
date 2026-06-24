export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'

export const APP_NAME = 'MoMo Global'
export const APP_DESCRIPTION = 'Ghana\'s premier virtual card platform'

export const CURRENCY = 'GHS'
export const SUPPORTED_CURRENCIES = ['GHS', 'USD', 'EUR', 'GBP']
export const SUPPORTED_PAYMENT_PROVIDERS = ['MTN_MOMO', 'TELECEL_CASH', 'AIRTELTIGO_MONEY'] as const

export const KYC_TIERS = {
  UNVERIFIED: { limit: 0, color: 'gray' },
  BASIC: { limit: 50000, color: 'bronze' },
  VERIFIED: { limit: 500000, color: 'silver' },
  PREMIUM: { limit: 5000000, color: 'gold' },
} as const

export const CARD_TYPES = {
  SINGLE_USE: 'Single Use',
  REUSABLE: 'Reusable',
  SUBSCRIPTION: 'Subscription',
} as const

export const TRANSACTION_TYPES: Record<string, string> = {
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  TRANSFER: 'Transfer',
  CARD_TOPUP: 'Card Top-up',
  SUBSCRIPTION_PAYMENT: 'Subscription Payment',
  REFERRAL_REWARD: 'Referral Reward',
  REFUND: 'Refund',
  FEE: 'Fee',
  REVERSAL: 'Reversal',
}

export const TRANSACTION_STATUSES: Record<string, string> = {
  PENDING: 'Pending',
  SUCCESS: 'Success',
  FAILED: 'Failed',
  REVERSED: 'Reversed',
  EXPIRED: 'Expired',
}

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  VERIFY_OTP: '/verify-otp',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/dashboard',
  WALLET: '/dashboard/wallet',
  WALLET_DEPOSIT: '/dashboard/wallet/deposit',
  WALLET_WITHDRAW: '/dashboard/wallet/withdraw',
  CARDS: '/dashboard/cards',
  CARDS_NEW: '/dashboard/cards/new',
  PAYMENTS_SEND: '/dashboard/payments/send',
  PAYMENTS_REQUEST: '/dashboard/payments/request',
  PAYMENTS_HISTORY: '/dashboard/payments/history',
  TRANSFER: '/dashboard/transfer',
  VAULTS: '/dashboard/vaults',
  CARD_DETAILS: (id: string) => `/dashboard/cards/${id}`,
  TRANSACTIONS: '/dashboard/transactions',
  TRANSACTION_DETAILS: (id: string) => `/dashboard/transactions/${id}`,
  PAYMENTS: '/dashboard/payments',
  PAYMENTS_SIMULATE: '/dashboard/payments/simulate',
  SUBSCRIPTIONS: '/dashboard/subscriptions',
  ANALYTICS: '/dashboard/analytics',
  REFERRALS: '/dashboard/referrals',
  REFERRALS_LEADERBOARD: '/dashboard/referrals/leaderboard',
  ANALYTICS_REPORTS: '/dashboard/analytics/reports',
  REWARDS: '/dashboard/rewards',
  SECURITY: '/dashboard/security',
  SUPPORT: '/dashboard/support',
  SUPPORT_TICKETS: '/dashboard/support/tickets',
  SUPPORT_NEW: '/dashboard/support/new',
  SUPPORT_TICKET: (id: string) => `/dashboard/support/${id}`,
  SETTINGS: '/dashboard/settings',
  SETTINGS_PROFILE: '/dashboard/settings/profile',
  SETTINGS_NOTIFICATIONS: '/dashboard/settings/notifications',
  SETTINGS_SECURITY: '/dashboard/settings/security',
  SETTINGS_KYC: '/dashboard/settings/kyc',
  SETTINGS_API: '/dashboard/settings/api-keys',
  COMPLIANCE: '/dashboard/compliance',
  DOCUMENTS: '/dashboard/documents',
  BUSINESS: '/dashboard/business',
  BUSINESS_TEAMS: '/dashboard/business/teams',
  BUSINESS_BUDGETS: '/dashboard/business/budgets',
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER: (id: string) => `/admin/users/${id}`,
  ADMIN_KYC: '/admin/kyc',
  ADMIN_TRANSACTIONS: '/admin/transactions',
  ADMIN_CARDS: '/admin/cards',
  ADMIN_FRAUD: '/admin/fraud',
  ADMIN_TICKETS: '/admin/support',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_RBAC: '/admin/rbac',
  ADMIN_ANALYTICS: '/admin/analytics',
}

export const GOLD = '#D4AF37'
export const GREEN = '#0A8754'
export const DARK_GREEN = '#065F3A'
export const LIGHT_GOLD = '#F0E6C8'
export const GHANA_FLAG_RED = '#CE1126'
export const GHANA_FLAG_YELLOW = '#FCD116'
export const GHANA_FLAG_GREEN = '#006B3F'
