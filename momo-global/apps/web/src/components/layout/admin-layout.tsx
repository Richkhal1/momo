'use client'

import { AdminSidebar, AdminNavbar } from '@/components/layout'
import { useUIStore } from '@/stores'
import { cn } from '@/lib/utils'

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />
      <div className={cn('transition-all duration-300', sidebarOpen ? 'ml-60' : 'ml-16')}>
        <AdminNavbar />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
