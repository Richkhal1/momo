'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Progress } from '@/components/ui'
import {
  Users, Wallet, ArrowRightLeft, Shield, AlertTriangle, TrendingUp,
  CreditCard, DollarSign, Activity, Server, UserCheck, Clock,
  CheckCircle, XCircle, ArrowUp, ArrowDown, RefreshCw,
} from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import { API_BASE_URL } from '@/lib/constants'
import Link from 'next/link'

const statDefs = [
  { label: 'Total Users', key: 'totalUsers', formatter: (v: number) => v.toLocaleString(), change: '+12%', changeType: 'up' as const, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10', href: '/admin/users' },
  { label: 'Active Users', key: null, value: '8,423', formatter: null, change: '+8%', changeType: 'up' as const, icon: UserCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10', href: '/admin/users' },
  { label: 'Total Transactions', key: 'totalTransactions', formatter: (v: number) => v.toLocaleString(), change: '+18%', changeType: 'up' as const, icon: ArrowRightLeft, color: 'text-cyan-400', bg: 'bg-cyan-500/10', href: '/admin/transactions' },
  { label: 'Volume (30d)', key: 'totalVolumeGhs', formatter: (v: number) => formatCurrency(v), change: '+15%', changeType: 'up' as const, icon: TrendingUp, color: 'text-gold', bg: 'bg-gold/10', href: '/admin/transactions' },
  { label: 'Revenue (30d)', key: null, value: formatCurrency(124500), formatter: null, change: '+22%', changeType: 'up' as const, icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10', href: '/admin/analytics' },
  { label: 'Pending KYC', key: 'pendingKyc', formatter: (v: number) => v.toLocaleString(), change: '-5%', changeType: 'down' as const, icon: Shield, color: 'text-yellow-400', bg: 'bg-yellow-500/10', href: '/admin/kyc' },
  { label: 'Fraud Flags', key: null, value: '28', formatter: null, change: '+3%', changeType: 'up' as const, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', href: '/admin/fraud' },
  { label: 'Active Cards', key: 'activeCards', formatter: (v: number) => v.toLocaleString(), change: '+6%', changeType: 'up' as const, icon: CreditCard, color: 'text-purple-400', bg: 'bg-purple-500/10', href: '/admin/cards' },
]

const recentAlerts = [
  { severity: 'CRITICAL' as const, message: 'Suspicious login pattern detected from IP range 45.x.x.x', time: '2m ago', href: '/admin/fraud' },
  { severity: 'HIGH' as const, message: 'Withdrawal limit exceeded for user #4821 — Kofi Mensah', time: '15m ago', href: '/admin/fraud' },
  { severity: 'MEDIUM' as const, message: 'KYC document #D3421 requires manual review', time: '32m ago', href: '/admin/kyc' },
  { severity: 'LOW' as const, message: 'New user registration spike: 142 users in last hour', time: '1h ago', href: '/admin/users' },
  { severity: 'HIGH' as const, message: 'Payment provider AirtelTigo returned errors (5% failure rate)', time: '2h ago', href: '/admin/providers' },
]

const quickActions = [
  { label: 'Create User', href: '/admin/users', icon: Users, description: 'Manually register a new user' },
  { label: 'Review KYC', href: '/admin/kyc', icon: Shield, description: '342 pending verifications' },
  { label: 'View Fraud Flags', href: '/admin/fraud', icon: AlertTriangle, description: '28 open flags' },
  { label: 'Pending Transactions', href: '/admin/transactions/pending', icon: Clock, description: '12 pending approvals' },
  { label: 'System Settings', href: '/admin/settings', icon: Activity, description: 'Configure platform' },
  { label: 'Provider Status', href: '/admin/providers', icon: Server, description: '3 payment providers' },
]

const systemHealth = [
  { label: 'API Response Time', value: '124ms', status: 'healthy' as const, percent: 92, href: '/admin/health' },
  { label: 'Database Connections', value: '23/100', status: 'healthy' as const, percent: 23, href: '/admin/health' },
  { label: 'Redis Cache Hit Rate', value: '94.2%', status: 'healthy' as const, percent: 94, href: '/admin/health' },
  { label: 'Memory Usage', value: '1.2 GB / 4 GB', status: 'healthy' as const, percent: 30, href: '/admin/health' },
  { label: 'Error Rate (24h)', value: '0.04%', status: 'healthy' as const, percent: 99.96, href: '/admin/health' },
  { label: 'Queue Backlog', value: '12 jobs', status: 'warning' as const, percent: 12, href: '/admin/health' },
]

const userGrowthData = [
  { month: 'Jan', users: 1200, active: 800 },
  { month: 'Feb', users: 1800, active: 1200 },
  { month: 'Mar', users: 2400, active: 1600 },
  { month: 'Apr', users: 3100, active: 2100 },
  { month: 'May', users: 3800, active: 2600 },
  { month: 'Jun', users: 4500, active: 3100 },
]

const platformControls = [
  { label: 'User Registration', status: 'open' as const, href: '/admin/settings' },
  { label: 'Deposits', status: 'open' as const, href: '/admin/settings' },
  { label: 'Withdrawals', status: 'open' as const, href: '/admin/settings' },
  { label: 'Card Issuance', status: 'open' as const, href: '/admin/settings' },
  { label: 'Transfers', status: 'open' as const, href: '/admin/settings' },
  { label: 'Referral System', status: 'open' as const, href: '/admin/settings' },
  { label: 'KYC Processing', status: 'open' as const, href: '/admin/kyc' },
  { label: 'Notifications', status: 'open' as const, href: '/admin/settings' },
  { label: 'API Access', status: 'open' as const, href: '/admin/settings' },
  { label: 'Maintenance Mode', status: 'closed' as const, href: '/admin/settings' },
  { label: 'Fraud Detection', status: 'open' as const, href: '/admin/fraud' },
  { label: 'Support Tickets', status: 'open' as const, href: '/admin/support' },
]

const severityVariant: Record<string, 'error' | 'warning' | 'info' | 'neutral'> = {
  CRITICAL: 'error',
  HIGH: 'warning',
  MEDIUM: 'info',
  LOW: 'neutral',
}

export default function AdminPage() {
  const [stats, setStats] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE_URL}/admin/dashboard/stats`)
      .then((r) => r.json())
      .then((data) => { setStats(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Full system control and monitoring</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="gap-1">
            <Activity className="h-3 w-3" />
            System Online
          </Badge>
          <Link href="/admin/health">
            <Button variant="outline" size="sm" className="gap-1">
              <RefreshCw className="h-3 w-3" />
              System Health
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statDefs.map((stat) => {
          const Icon = stat.icon
          const displayValue = loading ? 'Loading...' : (stat.key != null ? (stat.formatter?.(stats[stat.key] ?? 0) ?? '0') : stat.value!)
          return (
            <Link key={stat.label} href={stat.href}>
              <Card className="hover:border-gold/20 transition-colors cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className={cn('p-2 rounded-lg', stat.bg)}>
                      <Icon className={cn('h-5 w-5', stat.color)} />
                    </div>
                    <div className={cn(
                      'flex items-center gap-0.5 text-xs font-medium',
                      stat.changeType === 'up' ? 'text-emerald-400' : 'text-red-400',
                    )}>
                      {stat.changeType === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                      {stat.change}
                    </div>
                  </div>
                  <p className="mt-4 text-2xl font-bold text-white">{displayValue}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>User Growth</CardTitle>
              <Link href="/admin/analytics">
                <Button variant="ghost" size="sm">View Analytics</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative h-48">
              <svg className="w-full h-full" viewBox="0 0 500 180" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="totalGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="activeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polyline
                  fill="url(#totalGradient)"
                  stroke="#D4AF37"
                  strokeWidth="2"
                  points={userGrowthData.map((d, i) => {
                    const x = (i / (userGrowthData.length - 1)) * 490 + 10
                    const y = 170 - (d.users / 5000) * 160
                    return `${x},${y}`
                  }).join(' ')}
                />
                <polyline
                  fill="url(#activeGradient)"
                  stroke="#34D399"
                  strokeWidth="2"
                  points={userGrowthData.map((d, i) => {
                    const x = (i / (userGrowthData.length - 1)) * 490 + 10
                    const y = 170 - (d.active / 5000) * 160
                    return `${x},${y}`
                  }).join(' ')}
                />
              </svg>
              <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
                {userGrowthData.map((d) => (
                  <span key={d.month} className="text-[10px] text-muted-foreground">{d.month}</span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <Link href="/admin/health">
              <CardTitle className="hover:text-gold transition-colors cursor-pointer">System Health →</CardTitle>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {systemHealth.map((item) => (
                <Link key={item.label} href={item.href}>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-white">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">{item.value}</span>
                        <div className={cn(
                          'h-2 w-2 rounded-full',
                          item.status === 'healthy' ? 'bg-emerald-400' : 'bg-yellow-400',
                        )} />
                      </div>
                    </div>
                    <Progress
                      value={item.percent > 100 ? 100 : item.percent}
                      className={cn('h-1', item.status === 'healthy' ? 'bg-white/5' : 'bg-yellow-500/20')}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Alerts</CardTitle>
              <Link href="/admin/fraud">
                <Button variant="ghost" size="sm" className="text-xs">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentAlerts.map((alert, i) => (
                <Link key={i} href={alert.href}>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-midnight-light hover:bg-white/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <Badge variant={severityVariant[alert.severity]} className="shrink-0">{alert.severity}</Badge>
                      <div>
                        <p className="text-sm text-white">{alert.message}</p>
                        <p className="text-xs text-muted-foreground">{alert.time}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">View</Button>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Link key={action.href} href={action.href}>
                    <Card className="hover:border-gold/20 hover:bg-white/5 transition-all cursor-pointer group">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 rounded-lg bg-gold/10 group-hover:bg-gold/20 transition-colors">
                            <Icon className="h-4 w-4 text-gold" />
                          </div>
                        </div>
                        <p className="text-sm text-white font-medium">{action.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{action.description}</p>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Platform Controls</CardTitle>
            <Link href="/admin/settings">
              <Button variant="outline" size="sm">Manage Settings</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {platformControls.map((control) => (
              <Link key={control.label} href={control.href}>
                <div className="flex items-center justify-between p-3 rounded-lg bg-midnight-light hover:bg-white/5 transition-colors cursor-pointer">
                  <span className="text-sm text-white">{control.label}</span>
                  <div className={cn(
                    'flex items-center gap-1.5 text-xs font-medium',
                    control.status === 'open' ? 'text-emerald-400' : 'text-red-400',
                  )}>
                    {control.status === 'open' ? (
                      <CheckCircle className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {control.status === 'open' ? 'Open' : 'Closed'}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
