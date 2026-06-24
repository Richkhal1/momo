import apiClient from '../api-client'
import type { ReferralLink, Referral, ReferralPayout, ReferralStats, LeaderboardEntry, PaginatedResponse } from '../types'

export async function createReferralLink(data: { label?: string }): Promise<ReferralLink> {
  const res = await apiClient.post('/referral-links', data)
  return res.data
}

export async function getReferralLinks(query?: { isActive?: boolean; page?: number; limit?: number }): Promise<PaginatedResponse<ReferralLink>> {
  const res = await apiClient.get('/referral-links', { params: query })
  return res.data
}

export async function getReferralLink(id: string): Promise<ReferralLink> {
  const res = await apiClient.get(`/referral-links/${id}`)
  return res.data
}

export async function updateReferralLink(id: string, data: { label?: string; isActive?: boolean }): Promise<ReferralLink> {
  const res = await apiClient.put(`/referral-links/${id}`, data)
  return res.data
}

export async function deleteReferralLink(id: string): Promise<void> {
  await apiClient.delete(`/referral-links/${id}`)
}

export async function trackReferralClick(code: string): Promise<void> {
  await apiClient.post(`/referral-links/track/${code}`)
}

export async function getReferrals(query?: {
  status?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
  sort?: 'asc' | 'desc'
}): Promise<PaginatedResponse<Referral>> {
  const res = await apiClient.get('/referrals', { params: query })
  return res.data
}

export async function getReferralStats(): Promise<ReferralStats> {
  const res = await apiClient.get('/referrals/stats')
  return res.data
}

export async function getReferralTree(): Promise<unknown> {
  const res = await apiClient.get('/referrals/tree')
  return res.data
}

export async function requestPayout(data: { amount?: number }): Promise<ReferralPayout> {
  const res = await apiClient.post('/referral-payouts', data)
  return res.data
}

export async function getPayouts(query?: {
  status?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}): Promise<PaginatedResponse<ReferralPayout>> {
  const res = await apiClient.get('/referral-payouts', { params: query })
  return res.data
}

export async function getPayoutSummary(): Promise<{ totalEarnings: number; paidOut: number; pending: number; available: number }> {
  const res = await apiClient.get('/referral-payouts/summary')
  return res.data
}

export async function getLeaderboard(query?: { limit?: number; offset?: number; tier?: string; period?: string }): Promise<LeaderboardEntry[]> {
  const res = await apiClient.get('/referral-leaderboard', { params: query })
  return res.data
}

export async function getMyRank(): Promise<{ rank: number; totalParticipants: number }> {
  const res = await apiClient.get('/referral-leaderboard/my-rank')
  return res.data
}

export async function getLeaderboardTiers(): Promise<{ name: string; minReferrals: number; reward: number }[]> {
  const res = await apiClient.get('/referral-leaderboard/tiers')
  return res.data
}
