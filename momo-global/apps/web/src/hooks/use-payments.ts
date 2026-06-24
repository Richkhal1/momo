'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { paymentsApi } from '@/lib/api'
import { useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'
import { useRouter } from 'next/navigation'

export function useInitiatePayment() {
  const addToast = useUIStore((s) => s.addToast)
  const router = useRouter()

  return useMutation({
    mutationFn: paymentsApi.initiatePayment,
    onSuccess: (data) => {
      addToast({ type: 'success', title: 'Payment initiated' })
      router.push(`/payments/${data.id}`)
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useVerifyPayment() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: paymentsApi.verifyPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment'] })
      addToast({ type: 'success', title: 'Payment verified' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useRefundPayment() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: paymentsApi.refundPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      addToast({ type: 'success', title: 'Refund processed' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function usePaymentStatus(id: string) {
  return useQuery({
    queryKey: ['payment', id],
    queryFn: () => paymentsApi.checkPaymentStatus({ reference: id }),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data
      if (data && data.status !== 'PENDING') return false
      return 5000
    },
  })
}

export function usePaymentProviders() {
  return useQuery({
    queryKey: ['payment-providers'],
    queryFn: paymentsApi.getProviders,
  })
}
