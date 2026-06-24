'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Wallet, CreditCard, ArrowRightLeft, SendHorizontal,
  Users, BarChart3, HeadphonesIcon, Settings, ChevronDown,
  PiggyBank, Shield, FileText, Gift, LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/lib/constants'
import { useAuthStore, useUIStore } from '@/stores'
import { Button } from '@/components/ui'
import { useLogout } from '@/hooks'
import { useState } from 'react'

interface NavItem {
  label: string
  icon: React.ElementType
  href?: string
  children?: { label: string; href: string }[]
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, href: ROUTES.DASHBOARD },
  { label: 'Wallet', icon: Wallet, href: ROUTES.WALLET },
  { label: 'Cards', icon: CreditCard, href: ROUTES.CARDS },
  {
    label: 'Payments',
    icon: ArrowRightLeft,
    children: [
      { label: 'Send Money', href: ROUTES.PAYMENTS_SEND },
      { label: 'Request Payment', href: ROUTES.PAYMENTS_REQUEST },
      { label: 'Payment History', href: ROUTES.PAYMENTS_HISTORY },
    ],
  },
  { label: 'Transfer', icon: SendHorizontal, href: ROUTES.TRANSFER },
  { label: 'Vaults', icon: PiggyBank, href: ROUTES.VAULTS },
  { label: 'Referrals', icon: Gift, href: ROUTES.REFERRALS },
  {
    label: 'Analytics',
    icon: BarChart3,
    children: [
      { label: 'Overview', href: ROUTES.ANALYTICS },
      { label: 'Reports', href: ROUTES.ANALYTICS_REPORTS },
    ],
  },
  {
    label: 'Support',
    icon: HeadphonesIcon,
    children: [
      { label: 'Tickets', href: ROUTES.SUPPORT_TICKETS },
      { label: 'New Ticket', href: ROUTES.SUPPORT_NEW },
    ],
  },
  {
    label: 'Settings',
    icon: Settings,
    children: [
      { label: 'Profile', href: ROUTES.SETTINGS_PROFILE },
      { label: 'Security', href: ROUTES.SETTINGS_SECURITY },
      { label: 'Notifications', href: ROUTES.SETTINGS_NOTIFICATIONS },
      { label: 'API Keys', href: ROUTES.SETTINGS_API },
    ],
  },
  { label: 'Compliance', icon: Shield, href: ROUTES.COMPLIANCE },
  { label: 'Documents', icon: FileText, href: ROUTES.DOCUMENTS },
]

export function Sidebar() {
  const pathname = usePathname()
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const [expanded, setExpanded] = useState<string | null>(null)
  const logout = useLogout()

  const isActive = (href: string) => pathname === href || pathname?.startsWith(href + '/')

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expanded === item.label

    if (hasChildren) {
      return (
        <div key={item.label}>
          <button
            onClick={() => setExpanded(isExpanded ? null : item.label)}
            className={cn(
              'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors',
              'text-muted-foreground hover:text-white hover:bg-white/5',
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {sidebarOpen && (
              <>
                <span className="flex-1 text-left">{item.label}</span>
                <ChevronDown className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')} />
              </>
            )}
          </button>
          {sidebarOpen && isExpanded && (
            <div className="ml-8 mt-1 space-y-1">
              {item.children!.map((child) => (
                <Link
                  key={child.href}
                  href={child.href}
                  className={cn(
                    'block px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive(child.href)
                      ? 'text-gold bg-gold/10'
                      : 'text-muted-foreground hover:text-white hover:bg-white/5',
                  )}
                >
                  {child.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      )
    }

    return (
      <Link
        key={item.label}
        href={item.href!}
        className={cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
          isActive(item.href!)
            ? 'text-gold bg-gold/10'
            : 'text-muted-foreground hover:text-white hover:bg-white/5',
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {sidebarOpen && <span>{item.label}</span>}
      </Link>
    )
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-midnight border-r border-white/5 transition-all duration-300 flex flex-col',
        sidebarOpen ? 'w-60' : 'w-16',
      )}
    >
      <div className="flex items-center gap-3 h-16 px-4 border-b border-white/5">
        <div className="h-8 w-8 rounded-lg bg-gold flex items-center justify-center shrink-0">
          <span className="text-black font-bold text-sm">M</span>
        </div>
        {sidebarOpen && <span className="text-white font-bold text-lg">MoMo</span>}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {navItems.map(renderNavItem)}
      </nav>

      <div className="p-2 border-t border-white/5">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {sidebarOpen && <span>Log Out</span>}
        </Button>
      </div>
    </aside>
  )
}
