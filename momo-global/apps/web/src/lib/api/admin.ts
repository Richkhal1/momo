import apiClient from '../api-client'
import type { AdminUser, AdminDashboard, FraudFlag, SystemSetting, PaginatedResponse, Transaction } from '../types'

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const res = await apiClient.get('/admin/dashboard/metrics')
  return res.data
}

export async function getAdminRevenue(days?: number): Promise<{ revenue: Array<{ date: string; revenue: number }> }> {
  const res = await apiClient.get('/admin/dashboard/revenue', { params: { days } })
  return res.data
}

export async function getAdminHealth(): Promise<Record<string, unknown>> {
  const res = await apiClient.get('/admin/dashboard/health')
  return res.data
}

export async function getAdminUsers(query?: {
  search?: string
  kycTier?: string
  isActive?: boolean
  page?: number
  limit?: number
}): Promise<PaginatedResponse<AdminUser>> {
  const res = await apiClient.get('/admin/users', { params: query })
  return res.data
}

export async function getAdminUser(id: string): Promise<AdminUser> {
  const res = await apiClient.get(`/admin/users/${id}`)
  return res.data
}

export async function updateAdminUser(id: string, data: Partial<AdminUser>): Promise<AdminUser> {
  const res = await apiClient.patch(`/admin/users/${id}`, data)
  return res.data
}

export async function suspendUser(id: string, reason?: string): Promise<void> {
  await apiClient.post(`/admin/users/${id}/suspend`, { reason })
}

export async function activateUser(id: string): Promise<void> {
  await apiClient.post(`/admin/users/${id}/activate`)
}

export async function verifyUserKyc(id: string, tier: string): Promise<void> {
  await apiClient.post(`/admin/users/${id}/verify-kyc`, { tier })
}

export async function getUserActivity(id: string, page?: number, limit?: number): Promise<PaginatedResponse<unknown>> {
  const res = await apiClient.get(`/admin/users/${id}/activity`, { params: { page, limit } })
  return res.data
}

export async function getAdminTransactions(query?: {
  status?: string
  type?: string
  userId?: string
  search?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  limit?: number
}): Promise<PaginatedResponse<Transaction>> {
  const res = await apiClient.get('/admin/transactions', { params: query })
  return res.data
}

export async function getTransactionStats(days?: number): Promise<{ total: number; volume: number; fees: number; successRate: number }> {
  const res = await apiClient.get('/admin/transactions/stats', { params: { days } })
  return res.data
}

export async function getAdminTransaction(id: string): Promise<Transaction> {
  const res = await apiClient.get(`/admin/transactions/${id}`)
  return res.data
}

export async function getFraudFlags(query?: {
  severity?: string
  resolved?: boolean
  page?: number
  limit?: number
}): Promise<PaginatedResponse<FraudFlag>> {
  const res = await apiClient.get('/admin/fraud/flags', { params: query })
  return res.data
}

export async function resolveFraudFlag(id: string, data: { resolution: string; resolvedBy: string }): Promise<void> {
  await apiClient.post(`/admin/fraud/flags/${id}/resolve`, data)
}

export async function getFraudStats(): Promise<Record<string, unknown>> {
  const res = await apiClient.get('/admin/fraud/stats')
  return res.data
}

export async function getAdminSettings(group?: string): Promise<SystemSetting[]> {
  const res = await apiClient.get('/admin/settings', { params: { group } })
  return res.data
}

export async function updateAdminSetting(key: string, data: { value: unknown; group?: string; description?: string }): Promise<SystemSetting> {
  const res = await apiClient.put(`/admin/settings/${key}`, data)
  return res.data
}

export async function getAdminAnalytics(query?: {
  startDate?: string
  endDate?: string
  granularity?: string
}): Promise<Record<string, unknown>> {
  const res = await apiClient.get('/admin/analytics/dashboard', { params: query })
  return res.data
}

export async function getAdminAlerts(): Promise<{
  failedTransactions: number
  pendingPayouts: number
  flaggedFraud: number
  openTickets: number
  expiredCards: number
  totalAlerts: number
}> {
  const res = await apiClient.get('/admin/analytics/alerts')
  return res.data
}
