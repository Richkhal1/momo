import apiClient from '../api-client'
import type { PaymentRequest, PaginatedResponse } from '../types'

export async function initiatePayment(data: {
  provider: string
  amount: number
  currency?: string
  phone: string
  network?: string
  description?: string
  callbackUrl?: string
  idempotencyKey?: string
  metadata?: Record<string, unknown>
}): Promise<PaymentRequest> {
  const res = await apiClient.post('/payments/initiate', data)
  return res.data
}

export async function verifyPayment(data: {
  providerRef: string
  provider: string
}): Promise<{ status: string; transaction?: unknown }> {
  const res = await apiClient.post('/payments/verify', data)
  return res.data
}

export async function refundPayment(data: {
  transactionId: string
  provider: string
  amount?: number
  reason?: string
}): Promise<unknown> {
  const res = await apiClient.post('/payments/refund', data)
  return res.data
}

export async function checkPaymentStatus(data: {
  reference: string
  provider?: string
}): Promise<{ status: string; providerRef?: string }> {
  const res = await apiClient.get('/payments/status', { params: data })
  return res.data
}

export async function getProviders(): Promise<{ provider: string; name: string; isActive: boolean }[]> {
  const res = await apiClient.get('/payments/providers')
  return res.data
}
