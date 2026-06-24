'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, ArrowRightLeft, CreditCard, AlertTriangle,
  Settings, Shield, HeadphonesIcon, BarChart3, Activity, DollarSign,
  ChevronDown, LogOut, Server, FileText, ShieldCheck, UserCheck,
  RefreshCw, Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/stores'
import { Button } from '@/components/ui'
import { useLogout } from '@/hooks'
import { useState } from 'react'

const adminNavItems = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/admin',
    exact: true,
  },
  {
    label: 'Users',
    icon: Users,
    children: [
      { label: 'All Users', href: '/admin/users', icon: Users },
      { label: 'KYC Verification', href: '/admin/kyc', icon: UserCheck },
      { label: 'Roles & Permissions', href: '/admin/rbac', icon: ShieldCheck },
    ],
  },
  {
    label: 'Transactions',
    icon: ArrowRightLeft,
    children: [
      { label: 'All Transactions', href: '/admin/transactions', icon: ArrowRightLeft },
      { label: 'Pending Review', href: '/admin/transactions/pending', icon: RefreshCw },
    ],
  },
  {
    label: 'Cards',
    icon: CreditCard,
    href: '/admin/cards',
  },
  {
    label: 'Fraud Detection',
    icon: AlertTriangle,
    href: '/admin/fraud',
  },
  {
    label: 'Support Tickets',
    icon: HeadphonesIcon,
    href: '/admin/support',
  },
  {
    label: 'Analytics',
    icon: BarChart3,
    href: '/admin/analytics',
  },
  {
    label: 'RBAC',
    icon: ShieldCheck,
    href: '/admin/rbac',
  },
  {
    label: 'Payment Providers',
    icon: DollarSign,
    href: '/admin/providers',
  },
  {
    label: 'Fee Management',
    icon: FileText,
    href: '/admin/fees',
  },
  {
    label: 'System Health',
    icon: Server,
    href: '/admin/health',
  },
  {
    label: 'System Settings',
    icon: Settings,
    href: '/admin/settings',
  },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const [expanded, setExpanded] = useState<string | null>(null)
  const logout = useLogout()

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname?.startsWith(href)

  const renderItem = (item: {
    label: string
    icon: React.ElementType
    href?: string
    exact?: boolean
    children?: { label: string; href: string; icon: React.ElementType }[]
  }) => {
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
              item.children?.some((c) => isActive(c.href)) && 'text-gold bg-gold/5',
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
              {item.children!.map((child) => {
                const ChildIcon = child.icon
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors',
                      isActive(child.href)
                        ? 'text-gold bg-gold/10'
                        : 'text-muted-foreground hover:text-white hover:bg-white/5',
                    )}
                  >
                    <ChildIcon className="h-4 w-4" />
                    {child.label}
                  </Link>
                )
              })}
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
          isActive(item.href!, item.exact)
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
          <span className="text-black font-bold text-sm">A</span>
        </div>
        {sidebarOpen && (
          <div className="flex flex-col">
            <span className="text-white font-bold text-sm leading-tight">Admin Panel</span>
            <span className="text-[10px] text-gold">MoMo Global</span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-1 scrollbar-thin">
        {adminNavItems.map(renderItem)}
      </div>

      <div className="p-2 border-t border-white/5 space-y-1">
        <Link
          href="/dashboard"
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
            'text-muted-foreground hover:text-white hover:bg-white/5',
          )}
        >
          <LayoutDashboard className="h-5 w-5 shrink-0" />
          {sidebarOpen && <span>Back to User App</span>}
        </Link>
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
