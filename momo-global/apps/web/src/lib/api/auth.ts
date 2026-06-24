import apiClient from '../api-client'
import type { AuthResult, TokenPair, Session } from '../types'

export async function register(data: {
  firstName: string
  lastName: string
  email?: string
  phone: string
  password: string
  source?: string
  referralCode?: string
}): Promise<{ id: string; phone: string; email?: string; message: string }> {
  const res = await apiClient.post('/auth/register', data)
  return res.data
}

export async function login(data: {
  identifier: string
  password: string
  twoFactorCode?: string
  device?: Record<string, unknown>
}): Promise<AuthResult> {
  const res = await apiClient.post('/auth/login', data)
  return res.data
}

export async function refreshToken(refreshToken: string): Promise<TokenPair> {
  const res = await apiClient.post('/auth/refresh', { refreshToken })
  return res.data
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken })
}

export async function sendOtp(data: { recipient: string; purpose: string; channel?: string }): Promise<{ message: string }> {
  const res = await apiClient.post('/auth/otp/send', data)
  return res.data
}

export async function verifyOtp(data: { recipient: string; purpose: string; code: string }): Promise<{ message: string; verified: boolean }> {
  const res = await apiClient.post('/auth/otp/verify', data)
  return res.data
}

export async function loginWithOtp(data: { phone: string; code: string }): Promise<AuthResult> {
  const res = await apiClient.post('/auth/otp/login', data)
  return res.data
}

export async function forgotPassword(identifier: string): Promise<{ message: string; purpose: string }> {
  const res = await apiClient.post('/auth/forgot-password', { identifier })
  return res.data
}

export async function resetPassword(data: { identifier: string; otpCode: string; newPassword: string }): Promise<{ message: string }> {
  const res = await apiClient.post('/auth/reset-password', data)
  return res.data
}

export async function setup2FA(enable: boolean): Promise<{ qrCode?: string; secret?: string; enabled: boolean }> {
  const res = await apiClient.post('/auth/2fa/setup', { enable })
  return res.data
}

export async function verify2FA(code: string): Promise<{ valid: boolean }> {
  const res = await apiClient.post('/auth/2fa/verify', { code })
  return res.data
}

export async function getSessions(): Promise<Session[]> {
  const res = await apiClient.get('/auth/sessions')
  return res.data
}

export async function revokeSession(sessionId: string): Promise<void> {
  await apiClient.delete(`/auth/sessions/${sessionId}`)
}

export async function revokeAllSessions(): Promise<void> {
  await apiClient.delete('/auth/sessions')
}

export async function getProfile(): Promise<Record<string, unknown>> {
  const res = await apiClient.get('/auth/me')
  return res.data
}
