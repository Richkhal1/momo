'use client'

import { QueryProvider, AuthProvider } from '@/providers'
import { ToastContainer } from '@/components/ui'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        {children}
        <ToastContainer />
      </AuthProvider>
    </QueryProvider>
  )
}
