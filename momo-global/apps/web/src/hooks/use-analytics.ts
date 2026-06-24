'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { analyticsApi } from '@/lib/api'
import { useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'

export function useTrackEvent() {
  return useMutation({
    mutationFn: analyticsApi.trackEvent,
  })
}

export function useTrackBatch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: analyticsApi.trackBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics-metrics'] })
    },
  })
}

export function useMetrics(metric: string, query?: { startDate?: string; endDate?: string; granularity?: string; dimension?: string }) {
  return useQuery({
    queryKey: ['analytics-metrics', metric, query],
    queryFn: () => analyticsApi.getMetrics(metric, query),
    enabled: !!metric,
  })
}

export function useMetricSummary(name: string, period?: string) {
  return useQuery({
    queryKey: ['analytics-metric-summary', name, period],
    queryFn: () => analyticsApi.getMetricSummary(name, period),
    enabled: !!name,
  })
}

export function useMetricNames() {
  return useQuery({
    queryKey: ['analytics-metric-names'],
    queryFn: () => analyticsApi.getMetricNames(),
  })
}

export function useMetricDimensions(metric: string) {
  return useQuery({
    queryKey: ['analytics-metric-dimensions', metric],
    queryFn: () => analyticsApi.getMetricDimensions(metric),
    enabled: !!metric,
  })
}

export function useRetentionData(query?: { startDate?: string; endDate?: string; periods?: number[] }) {
  return useQuery({
    queryKey: ['analytics-retention', query],
    queryFn: () => analyticsApi.getRetentionData(query),
  })
}

export function useRevenueSummary(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['analytics-revenue-summary', startDate, endDate],
    queryFn: () => analyticsApi.getRevenueSummary(startDate, endDate),
  })
}

export function useRevenueTimeSeries(granularity?: string, startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['analytics-revenue-timeseries', granularity, startDate, endDate],
    queryFn: () => analyticsApi.getRevenueTimeSeries(granularity, startDate, endDate),
  })
}

export function useRevenueBreakdown(date?: string) {
  return useQuery({
    queryKey: ['analytics-revenue-breakdown', date],
    queryFn: () => analyticsApi.getRevenueBreakdown(date),
  })
}

export function useFeeRate(type: string, startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['analytics-fee-rate', type, startDate, endDate],
    queryFn: () => analyticsApi.getFeeRate(type, startDate, endDate),
    enabled: !!type,
  })
}
