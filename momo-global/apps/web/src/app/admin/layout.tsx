'use client'

import { AdminLayout } from '@/components/layout'
import { useAuthStore } from '@/stores'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    } else if (!isLoading && user && !user.isAdmin) {
      router.push('/dashboard')
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-lg bg-gold animate-pulse flex items-center justify-center">
          <span className="text-black font-bold text-sm">M</span>
        </div>
      </div>
    )
  }

  if (!user?.isAdmin) {
    return null
  }

  return <AdminLayout>{children}</AdminLayout>
}
