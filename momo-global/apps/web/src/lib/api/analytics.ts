import apiClient from '../api-client'
import type { MetricResponse, MetricSummary, RetentionCohort, RevenueSummary } from '../types'

export async function trackEvent(data: { event: string; category: string; label?: string; value?: number; properties?: Record<string, unknown>; sessionId?: string }): Promise<{ tracked: boolean }> {
  const res = await apiClient.post('/analytics/events', data)
  return res.data
}

export async function trackBatch(events: Array<{ event: string; category: string; label?: string; value?: number; properties?: Record<string, unknown>; sessionId?: string }>): Promise<{ tracked: number }> {
  const res = await apiClient.post('/analytics/events/batch', { events })
  return res.data
}

export async function getMetrics(metric: string, query?: { startDate?: string; endDate?: string; granularity?: string; dimension?: string }): Promise<MetricResponse> {
  const res = await apiClient.get(`/analytics/metrics/${metric}`, { params: query })
  return res.data
}

export async function getMetricSummary(metric: string, startDate?: string, endDate?: string): Promise<MetricSummary> {
  const res = await apiClient.get(`/analytics/metrics/${metric}/summary`, { params: { startDate, endDate } })
  return res.data
}

export async function getMetricNames(): Promise<string[]> {
  const res = await apiClient.get('/analytics/metrics')
  return res.data
}

export async function getMetricDimensions(metric: string): Promise<string[]> {
  const res = await apiClient.get(`/analytics/metrics/${metric}/dimensions`)
  return res.data
}

export async function getRetentionData(query?: { startDate?: string; endDate?: string; periods?: number[] }): Promise<{ periods: number[]; cohorts: RetentionCohort[]; summary: Record<string, unknown> }> {
  const res = await apiClient.get('/analytics/retention', { params: query })
  return res.data
}

export async function getLatestRetention(limit?: number): Promise<RetentionCohort[]> {
  const res = await apiClient.get('/analytics/retention/latest', { params: { limit } })
  return res.data
}

export async function getRevenueSummary(startDate?: string, endDate?: string): Promise<RevenueSummary> {
  const res = await apiClient.get('/analytics/revenue', { params: { startDate, endDate } })
  return res.data
}

export async function getRevenueTimeSeries(granularity?: string, startDate?: string, endDate?: string): Promise<{ granularity: string; data: Array<{ period: string; revenue: number }> }> {
  const res = await apiClient.get('/analytics/revenue/timeseries', { params: { granularity, startDate, endDate } })
  return res.data
}

export async function getRevenueBreakdown(date?: string): Promise<{ date: string; totalRevenue: number; breakdown: Array<{ type: string; revenue: number }> }> {
  const res = await apiClient.get('/analytics/revenue/breakdown', { params: { date } })
  return res.data
}

export async function getFeeRate(type: string, startDate?: string, endDate?: string): Promise<{ type: string; effectiveFeeRate: number; totalVolume: number; totalFees: number }> {
  const res = await apiClient.get(`/analytics/revenue/fee-rate/${type}`, { params: { startDate, endDate } })
  return res.data
}
