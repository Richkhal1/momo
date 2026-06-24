'use client'

import { useAuthStore } from '@/stores'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    } else if (!isLoading && user && !user.isAdmin) {
      router.push('/dashboard')
    } else if (!isLoading && user?.isAdmin && pathname === '/dashboard/admin') {
      router.push('/admin')
    }
  }, [user, isLoading, router, pathname])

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

  return <>{children}</>
}
