'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge } from '@/components/ui'
import { Users, Wallet, ArrowRightLeft, Shield, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

const stats = [
  { label: 'Total Users', value: '12,847', change: '+12%', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { label: 'Total Transactions', value: '84,392', change: '+8%', icon: ArrowRightLeft, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { label: 'Transaction Volume', value: formatCurrency(24500000), change: '+15%', icon: TrendingUp, color: 'text-gold', bg: 'bg-gold/10' },
  { label: 'Pending KYC', value: '342', change: '-5%', icon: Shield, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  { label: 'Fraud Flags', value: '28', change: '+3%', icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10' },
]

const alerts = [
  { severity: 'HIGH', message: 'Suspicious login from new IP address', time: '2m ago', variant: 'error' as const },
  { severity: 'MEDIUM', message: 'Withdrawal limit exceeded for user #4821', time: '15m ago', variant: 'warning' as const },
  { severity: 'LOW', message: 'New user registration spike detected', time: '1h ago', variant: 'info' as const },
]

const quickLinks = [
  { label: 'User Management', href: ROUTES.ADMIN_USERS, icon: Users },
  { label: 'Transactions', href: ROUTES.ADMIN_TRANSACTIONS, icon: ArrowRightLeft },
  { label: 'Fraud Detection', href: ROUTES.ADMIN_FRAUD, icon: AlertTriangle },
  { label: 'System Settings', href: ROUTES.ADMIN_SETTINGS, icon: Shield },
]

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">System overview and management</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className={cn('p-2 rounded-lg', stat.bg)}>
                    <Icon className={cn('h-5 w-5', stat.color)} />
                  </div>
                  <span className={cn('text-xs font-medium', stat.change.startsWith('+') ? 'text-emerald-400' : 'text-red-400')}>{stat.change}</span>
                </div>
                <p className="mt-4 text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Recent Alerts</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {alerts.map((alert, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-midnight-light">
                  <div className="flex items-center gap-3">
                    <Badge variant={alert.variant}>{alert.severity}</Badge>
                    <div>
                      <p className="text-sm text-white">{alert.message}</p>
                      <p className="text-xs text-muted-foreground">{alert.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quick Links</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickLinks.map((link) => {
                const Icon = link.icon
                return (
                  <Link key={link.href} href={link.href}>
                    <Card className="hover:border-gold/20 transition-colors cursor-pointer">
                      <CardContent className="p-4 flex items-center gap-3">
                        <Icon className="h-5 w-5 text-gold" />
                        <span className="text-sm text-white font-medium">{link.label}</span>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
