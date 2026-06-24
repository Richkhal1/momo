import apiClient from '../api-client'
import type { VirtualCard, CardTransaction, PaginatedResponse } from '../types'

export async function createCard(data: {
  cardType?: string
  currency?: string
  name?: string
  spendingLimit?: number
  monthlyLimit?: number
  initialTopup?: number
  billingAddressId?: string
}): Promise<VirtualCard> {
  const res = await apiClient.post('/cards', data)
  return res.data
}

export async function getCards(): Promise<VirtualCard[]> {
  const res = await apiClient.get('/cards')
  return res.data
}

export async function getCard(id: string): Promise<VirtualCard> {
  const res = await apiClient.get(`/cards/${id}`)
  return res.data
}

export async function getCardBalance(id: string): Promise<{ balance: number; currency: string }> {
  const res = await apiClient.get(`/cards/balance/${id}`)
  return res.data
}

export async function revealPan(id: string): Promise<{ pan: string }> {
  const res = await apiClient.post(`/cards/${id}/reveal-pan`)
  return res.data
}

export async function revealCvv(id: string): Promise<{ cvv: string }> {
  const res = await apiClient.post(`/cards/${id}/reveal-cvv`)
  return res.data
}

export async function freezeCard(id: string): Promise<VirtualCard> {
  const res = await apiClient.post(`/cards/${id}/freeze`)
  return res.data
}

export async function unfreezeCard(id: string): Promise<VirtualCard> {
  const res = await apiClient.post(`/cards/${id}/unfreeze`)
  return res.data
}

export async function terminateCard(id: string): Promise<VirtualCard> {
  const res = await apiClient.post(`/cards/${id}/terminate`)
  return res.data
}

export async function topUpCard(id: string, data: { amount: number; idempotencyKey?: string; description?: string }): Promise<VirtualCard> {
  const res = await apiClient.post(`/cards/${id}/topup`, data)
  return res.data
}

export async function getCardTransactions(id: string, query?: {
  page?: number
  limit?: number
  type?: string
  startDate?: string
  endDate?: string
  sort?: 'asc' | 'desc'
}): Promise<PaginatedResponse<CardTransaction>> {
  const res = await apiClient.get(`/cards/${id}/transactions`, { params: query })
  return res.data
}
