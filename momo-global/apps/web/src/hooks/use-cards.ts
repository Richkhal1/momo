'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cardsApi } from '@/lib/api'
import { useWalletStore, useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'

export function useCards() {
  const setCards = useWalletStore((s) => s.setCards)

  return useQuery({
    queryKey: ['cards'],
    queryFn: async () => {
      const data = await cardsApi.getCards()
      setCards(data)
      return data
    },
  })
}

export function useCard(id: string) {
  return useQuery({
    queryKey: ['card', id],
    queryFn: () => cardsApi.getCard(id),
    enabled: !!id,
  })
}

export function useCardBalance(id: string) {
  return useQuery({
    queryKey: ['card-balance', id],
    queryFn: () => cardsApi.getCardBalance(id),
    enabled: !!id,
  })
}

export function useCardTransactions(id: string, query?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['card-transactions', id, query],
    queryFn: () => cardsApi.getCardTransactions(id, query),
    enabled: !!id,
  })
}

export function useCreateCard() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: cardsApi.createCard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      addToast({ type: 'success', title: 'Card created successfully' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useFreezeCard() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: (id: string) => cardsApi.freezeCard(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['card', id] })
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      addToast({ type: 'success', title: 'Card frozen' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useUnfreezeCard() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: (id: string) => cardsApi.unfreezeCard(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['card', id] })
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      addToast({ type: 'success', title: 'Card unfrozen' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useTerminateCard() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: (id: string) => cardsApi.terminateCard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      addToast({ type: 'success', title: 'Card terminated' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useTopUpCard() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: ({ id, amount, description }: { id: string; amount: number; description?: string }) =>
      cardsApi.topUpCard(id, { amount, description }),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['card', id] })
      queryClient.invalidateQueries({ queryKey: ['card-balance', id] })
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      addToast({ type: 'success', title: 'Card topped up' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}
