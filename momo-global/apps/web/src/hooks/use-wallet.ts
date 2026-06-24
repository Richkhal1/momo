'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { walletApi } from '@/lib/api'
import { useWalletStore, useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'

export function useWallet() {
  const setWallet = useWalletStore((s) => s.setWallet)

  return useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const data = await walletApi.getBalance()
      setWallet(data)
      return data
    },
  })
}

export function useCreateWallet() {
  const setWallet = useWalletStore((s) => s.setWallet)

  return useMutation({
    mutationFn: walletApi.createWallet,
    onSuccess: (data) => setWallet(data),
  })
}

export function useTransactions(query?: Parameters<typeof walletApi.getTransactions>[0]) {
  return useQuery({
    queryKey: ['transactions', query],
    queryFn: () => walletApi.getTransactions(query),
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => walletApi.getTransaction(id),
    enabled: !!id,
  })
}

export function useDeposit() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: walletApi.requestDeposit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      addToast({ type: 'success', title: 'Deposit request submitted' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useWithdrawal() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: walletApi.requestWithdrawal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      addToast({ type: 'success', title: 'Withdrawal request submitted' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useTransfer() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: walletApi.transfer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      addToast({ type: 'success', title: 'Transfer completed' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useReverseTransaction() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; reason: string; metadata?: Record<string, unknown> }) =>
      walletApi.reverseTransaction(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      addToast({ type: 'success', title: 'Transaction reversed' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useStatement(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['statement', startDate, endDate],
    queryFn: () => walletApi.getStatement(startDate, endDate),
  })
}

export function useUpdateLimits() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: ({ dailyLimit, monthlyLimit }: { dailyLimit: number; monthlyLimit: number }) =>
      walletApi.updateLimits(dailyLimit, monthlyLimit),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      addToast({ type: 'success', title: 'Limits updated' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}
