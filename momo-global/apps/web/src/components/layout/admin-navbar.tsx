'use client'

import { Menu, Bell, Search, Shield, AlertTriangle, Settings } from 'lucide-react'
import { useUIStore } from '@/stores'
import { useAuthStore } from '@/stores'
import {
  Avatar, AvatarFallback, Button, DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger, Badge,
} from '@/components/ui'
import { useLogout } from '@/hooks'
import Link from 'next/link'

export function AdminNavbar() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const user = useAuthStore((s) => s.user)
  const logout = useLogout()

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()
    : 'A'

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-white/5 bg-midnight/80 backdrop-blur-md px-6">
      <Button variant="ghost" size="icon" onClick={toggleSidebar} className="shrink-0">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden sm:flex items-center gap-2">
        <Shield className="h-4 w-4 text-gold" />
        <span className="text-xs font-medium text-gold uppercase tracking-wider">Admin</span>
      </div>

      <div className="flex-1" />

      <div className="relative hidden sm:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search users, transactions..."
          className="h-9 w-64 rounded-lg border border-white/10 bg-midnight-light pl-9 pr-3 text-sm text-white placeholder:text-muted-foreground focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </div>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="relative">
          <AlertTriangle className="h-5 w-5 text-yellow-400" />
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center">2</span>
        </Button>

        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-gold text-[10px] font-bold text-black flex items-center justify-center">5</span>
        </Button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="gap-2 px-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs bg-gold/20 text-gold">{initials}</AvatarFallback>
            </Avatar>
            <span className="hidden sm:inline text-sm text-white">
              {user?.firstName} {user?.lastName}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-gold" />
              <span>Admin Account</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => window.location.href = '/dashboard/settings/profile'}>
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => window.location.href = '/admin/settings'}>
            <Settings className="h-4 w-4 mr-2" />
            Admin Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => window.location.href = '/dashboard'}>
            Switch to User View
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout.mutate()} disabled={logout.isPending}>
            {logout.isPending ? 'Logging out...' : 'Log Out'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
