import { ReferralStatus, ReferralRewardType, PayoutStatus } from '@prisma/client'

export interface ReferralStats {
  totalReferrals: number
  activeReferrals: number
  convertedReferrals: number
  totalEarnings: number
  pendingEarnings: number
  paidEarnings: number
  pendingPayout: number
  thisMonthReferrals: number
  thisMonthEarnings: number
  conversionRate: number
  leaderboardRank: number | null
  currentTier: { name: string; level: number; multiplier: number } | null
}

export interface LeaderboardEntry {
  rank: number
  userId: string
  firstName: string
  lastName: string
  totalReferrals: number
  convertedReferrals: number
  totalEarnings: number
  tierName: string
  color: string | null
}

export interface CommissionCalculationResult {
  referralId: string
  referrerId: string
  transactionId: string
  baseAmount: number
  percentageAmount: number
  fixedAmount: number
  totalAmount: number
  tierMultiplier: number
  finalAmount: number
  level: number
  ruleName: string
}

export interface PayoutSummary {
  totalPending: number
  totalPaid: number
  totalFailed: number
  pendingCount: number
  paidCount: number
  availableForPayout: number
  lastPayoutDate: Date | null
}

export interface ReferralTree {
  userId: string
  firstName: string
  lastName: string
  referrals: ReferralTreeNode[]
}

export interface ReferralTreeNode {
  id: string
  refereeId: string
  firstName: string
  lastName: string
  status: ReferralStatus
  level: number
  earnings: number
  createdAt: Date
  convertedAt: Date | null
  children: ReferralTreeNode[]
}
