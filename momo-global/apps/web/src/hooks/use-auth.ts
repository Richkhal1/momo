'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api'
import { useAuthStore, useUIStore } from '@/stores'
import { normalizeError } from '@/lib/api-client'
import { ROUTES } from '@/lib/constants'

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const addToast = useUIStore((s) => s.addToast)
  const router = useRouter()

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setTokens(data.tokens)
      setUser(data.user as any)
      addToast({ type: 'success', title: 'Welcome back!', duration: 3000 })
      router.push(ROUTES.DASHBOARD)
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useRegister() {
  const addToast = useUIStore((s) => s.addToast)
  const router = useRouter()

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      addToast({ type: 'success', title: data.message, duration: 5000 })
      router.push(`${ROUTES.VERIFY_OTP}?recipient=${encodeURIComponent(data.phone)}&purpose=PHONE_VERIFICATION`)
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useLogout() {
  const refreshToken = useAuthStore((s) => s.refreshToken)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: () => authApi.logout(refreshToken!),
    onSettled: () => {
      clearAuth()
      queryClient.clear()
      router.push(ROUTES.LOGIN)
    },
  })
}

export function useSendOtp() {
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: authApi.sendOtp,
    onSuccess: () => {
      addToast({ type: 'success', title: 'OTP sent successfully' })
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useVerifyOtp() {
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: authApi.verifyOtp,
    onSuccess: (data) => {
      if (data.verified) {
        addToast({ type: 'success', title: 'Verified successfully' })
      }
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useForgotPassword() {
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: (identifier: string) => authApi.forgotPassword(identifier),
    onSuccess: () => {
      addToast({ type: 'success', title: 'If the account exists, a reset code has been sent.' })
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useResetPassword() {
  const addToast = useUIStore((s) => s.addToast)
  const router = useRouter()

  return useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => {
      addToast({ type: 'success', title: 'Password reset successfully' })
      router.push(ROUTES.LOGIN)
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useSetup2FA() {
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: authApi.setup2FA,
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useVerify2FA() {
  return useMutation({
    mutationFn: authApi.verify2FA,
  })
}

export function useSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: authApi.getSessions,
  })
}

export function useRevokeSession() {
  const queryClient = useQueryClient()
  const addToast = useUIStore((s) => s.addToast)

  return useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
      addToast({ type: 'success', title: 'Session revoked' })
    },
    onError: (error) => {
      addToast({ type: 'error', title: normalizeError(error) })
    },
  })
}

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: authApi.getProfile,
  })
}
