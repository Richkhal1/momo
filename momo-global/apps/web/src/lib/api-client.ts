import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL } from './constants'
import type { ApiError } from './types'

let storeRef: { getState: () => { accessToken: string | null; refreshToken: string | null; setTokens: (t: { accessToken: string; refreshToken: string; expiresIn: number }) => void; clearAuth: () => void } } | null = null

export function setStoreRef(ref: typeof storeRef) {
  storeRef = ref
}

let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (error: unknown) => void }> = []

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else prom.resolve(token!)
  })
  failedQueue = []
}

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (storeRef) {
      const token = storeRef.getState().accessToken
      if (token) config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/otp/send', '/auth/otp/verify', '/auth/forgot-password', '/auth/reset-password']

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    const isAuthEndpoint = AUTH_ENDPOINTS.some((ep) => originalRequest?.url?.includes(ep))

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return apiClient(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = storeRef?.getState().refreshToken
        if (!refreshToken) throw new Error('No refresh token')

        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
        const tokens = response.data

        storeRef?.getState().setTokens(tokens)
        processQueue(null, tokens.accessToken)

        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`
        return apiClient(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        storeRef?.getState().clearAuth()
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login'
        }
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

export function normalizeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiError | undefined
    if (data?.message) return data.message
    if (error.response?.status === 429) return 'Too many requests. Please try again later.'
    if (error.response?.status === 403) return 'You do not have permission to perform this action.'
    if (error.response?.status === 404) return 'Resource not found.'
    if (error.response?.status === 409) return data?.message || 'Resource already exists.'
    if (error.code === 'ECONNREFUSED') return 'Unable to connect to server. Please try again.'
    if (error.code === 'ECONNABORTED') return 'Request timed out. Please try again.'
    return 'An unexpected error occurred. Please try again.'
  }
  if (error instanceof Error) return error.message
  return 'An unexpected error occurred.'
}

export default apiClient
