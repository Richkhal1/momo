import apiClient from '../api-client'
import type { Wallet, Transaction, LedgerEntry, PaginatedResponse } from '../types'

export async function createWallet(): Promise<Wallet> {
  const res = await apiClient.post('/wallet/create')
  return res.data
}

export async function getBalance(): Promise<Wallet> {
  const res = await apiClient.get('/wallet/balance')
  return res.data
}

export async function requestDeposit(data: {
  amount: number
  provider: string
  momoMsisdn?: string
  network?: string
  callbackUrl?: string
  idempotencyKey?: string
  description?: string
}): Promise<Transaction> {
  const res = await apiClient.post('/wallet/deposits', data)
  return res.data
}

export async function confirmDeposit(data: {
  reference: string
  status: 'SUCCESS' | 'FAILED'
  providerRef?: string
  callbackData?: Record<string, unknown>
}): Promise<Transaction> {
  const res = await apiClient.post('/wallet/deposits/confirm', data)
  return res.data
}

export async function requestWithdrawal(data: {
  amount: number
  destinationType: 'MOMO' | 'BANK'
  accountId?: string
  momoMsisdn?: string
  network?: string
  description?: string
  idempotencyKey?: string
}): Promise<Transaction> {
  const res = await apiClient.post('/wallet/withdrawals', data)
  return res.data
}

export async function confirmWithdrawal(data: {
  reference: string
  status: 'SUCCESS' | 'FAILED'
  providerRef?: string
  failureReason?: string
}): Promise<Transaction> {
  const res = await apiClient.post('/wallet/withdrawals/confirm', data)
  return res.data
}

export async function transfer(data: {
  recipientWalletId: string
  amount: number
  description?: string
}): Promise<Transaction> {
  const res = await apiClient.post('/wallet/transfers', data)
  return res.data
}

export async function getTransactions(query?: {
  page?: number
  limit?: number
  type?: string
  status?: string
  startDate?: string
  endDate?: string
  sort?: 'asc' | 'desc'
}): Promise<PaginatedResponse<Transaction>> {
  const res = await apiClient.get('/wallet/transactions', { params: query })
  return res.data
}

export async function getTransaction(id: string): Promise<Transaction> {
  const res = await apiClient.get(`/wallet/transactions/${id}`)
  return res.data
}

export async function reverseTransaction(id: string, data: { reason: string; metadata?: Record<string, unknown> }): Promise<Transaction> {
  const res = await apiClient.post(`/wallet/transactions/${id}/reverse`, data)
  return res.data
}

export async function getStatement(startDate?: string, endDate?: string): Promise<{ walletId: string; entries: LedgerEntry[] }> {
  const res = await apiClient.get('/wallet/statement', { params: { startDate, endDate } })
  return res.data
}

export async function updateLimits(dailyLimit: number, monthlyLimit: number): Promise<Wallet> {
  const res = await apiClient.put('/wallet/limits', { dailyLimit, monthlyLimit })
  return res.data
}
