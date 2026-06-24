'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useAuthStore } from '@/stores'
import { setStoreRef } from '@/lib/api-client'

interface AuthContextType {
  isReady: boolean
}

const AuthContext = createContext<AuthContextType>({ isReady: false })

export function useAuthContext() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const setLoading = useAuthStore((s) => s.setLoading)

  useEffect(() => {
    setStoreRef(useAuthStore as any)
    setLoading(false)
    setIsReady(true)
  }, [setLoading])

  return (
    <AuthContext.Provider value={{ isReady }}>
      {children}
    </AuthContext.Provider>
  )
}
