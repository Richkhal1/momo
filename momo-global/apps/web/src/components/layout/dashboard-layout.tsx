'use client'

import { Sidebar, Navbar } from '@/components/layout'
import { useUIStore } from '@/stores'
import { cn } from '@/lib/utils'

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className={cn('transition-all duration-300', sidebarOpen ? 'ml-60' : 'ml-16')}>
        <Navbar />
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
