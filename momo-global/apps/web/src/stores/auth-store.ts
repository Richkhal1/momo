import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TokenPair, User } from '../lib/types'

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  expiresIn: number
  isAuthenticated: boolean
  isLoading: boolean

  setUser: (user: User) => void
  setTokens: (tokens: TokenPair) => void
  setLoading: (loading: boolean) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      expiresIn: 0,
      isAuthenticated: false,
      isLoading: true,

      setUser: (user) => set({ user, isAuthenticated: true }),

      setTokens: (tokens) =>
        set({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: tokens.expiresIn,
          isAuthenticated: true,
        }),

      setLoading: (loading) => set({ isLoading: loading }),

      clearAuth: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          expiresIn: 0,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'momo-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        expiresIn: state.expiresIn,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
