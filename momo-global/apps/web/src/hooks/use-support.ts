'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supportApi } from '@/lib/api'
import { useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'

export function useCreateTicket() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: supportApi.createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] })
      addToast({ type: 'success', title: 'Ticket created' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}

export function useTickets(query?: { status?: string; priority?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['support-tickets', query],
    queryFn: () => supportApi.getTickets(query),
  })
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: ['support-ticket', id],
    queryFn: () => supportApi.getTicket(id),
    enabled: !!id,
  })
}

export function useReplyToTicket() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: ({ ticketId, message }: { ticketId: string; message: string }) =>
      supportApi.replyToTicket(ticketId, { message }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['support-ticket', variables.ticketId] })
      addToast({ type: 'success', title: 'Reply sent' })
    },
    onError: (error) => addToast({ type: 'error', title: normalizeError(error) }),
  })
}
