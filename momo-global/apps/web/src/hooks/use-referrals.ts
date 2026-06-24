'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { referralsApi } from '@/lib/api'
import { useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'

export function useReferralLinks(query?: { isActive?: boolean; page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['referral-links', query],
    queryFn: () => referralsApi.getReferralLinks(query),
  })
}

export function useCreateReferralLink() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: referralsApi.createReferralLink,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-links'] })
      addToast({ type: 'success', title: 'Referral link created' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useUpdateReferralLink() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { label: string; active?: boolean } }) =>
      referralsApi.updateReferralLink(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-links'] })
      addToast({ type: 'success', title: 'Referral link updated' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useDeleteReferralLink() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: (id: string) => referralsApi.deleteReferralLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-links'] })
      addToast({ type: 'success', title: 'Referral link deleted' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useReferrals(query?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['referrals', query],
    queryFn: () => referralsApi.getReferrals(query),
  })
}

export function useReferralStats() {
  return useQuery({
    queryKey: ['referral-stats'],
    queryFn: () => referralsApi.getReferralStats(),
  })
}

export function useReferralTree() {
  return useQuery({
    queryKey: ['referral-tree'],
    queryFn: () => referralsApi.getReferralTree(),
  })
}

export function useReferralPayouts(query?: { status?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['referral-payouts', query],
    queryFn: () => referralsApi.getPayouts(query),
  })
}

export function useRequestPayout() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: referralsApi.requestPayout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-payouts'] })
      queryClient.invalidateQueries({ queryKey: ['referral-stats'] })
      addToast({ type: 'success', title: 'Payout requested' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useLeaderboard(query?: { limit?: number; offset?: number; tier?: string; period?: string }) {
  return useQuery({
    queryKey: ['referral-leaderboard', query],
    queryFn: () => referralsApi.getLeaderboard(query),
  })
}

export function useMyRank() {
  return useQuery({
    queryKey: ['my-referral-rank'],
    queryFn: () => referralsApi.getMyRank(),
  })
}

export function useLeaderboardTiers() {
  return useQuery({
    queryKey: ['referral-tiers'],
    queryFn: () => referralsApi.getLeaderboardTiers(),
  })
}
