'use client'

import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { TrendingUp, TrendingDown, DollarSign, Users, ArrowRightLeft, CreditCard, Download, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

const metrics = [
  { label: 'Total Revenue', value: 'GHS 384,290', change: '+12.5%', positive: true, color: 'text-emerald-400', href: '/admin/transactions' },
  { label: 'Total Users', value: '12,847', change: '+8.3%', positive: true, color: 'text-blue-400', href: '/admin/users' },
  { label: 'Transactions', value: '45,221', change: '+15.2%', positive: true, color: 'text-gold', href: '/admin/transactions' },
  { label: 'Chargebacks', value: 'GHS 2,450', change: '-5.1%', positive: true, color: 'text-red-400', href: '/admin/fraud' },
  { label: 'Avg. Transaction', value: 'GHS 84.50', change: '+2.3%', positive: true, color: 'text-white', href: '/admin/transactions' },
  { label: 'Active Cards', value: '982', change: '+22.7%', positive: true, color: 'text-purple-400', href: '/admin/cards' },
]

const revenueBreakdown = [
  { source: 'Transfer Fees', amount: 142_800, percentage: 37.2 },
  { source: 'Card Fees', amount: 86_400, percentage: 22.5 },
  { source: 'Withdrawal Fees', amount: 52_100, percentage: 13.6 },
  { source: 'Merchant Fees', amount: 48_990, percentage: 12.8 },
  { source: 'FX Spread', amount: 38_000, percentage: 9.9 },
  { source: 'Other', amount: 15_000, percentage: 4.0 },
]

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Analytics</h1>
          <p className="text-sm text-muted-foreground">Detailed metrics and performance insights</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1"><Download className="h-3 w-3" /> Export Report</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {metrics.map((m) => (
          <Link key={m.label} href={m.href}>
            <Card className="hover:border-gold/20 transition-colors cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-white">{m.value}</p>
                    <p className="text-sm text-muted-foreground">{m.label}</p>
                  </div>
                  <span className={cn('flex items-center gap-1 text-sm font-medium', m.positive ? 'text-emerald-400' : 'text-red-400')}>
                    {m.positive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {m.change}
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-white">Revenue Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {revenueBreakdown.map((item) => (
              <div key={item.source} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white">{item.source}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">{item.percentage}%</span>
                    <span className="text-white font-medium">GHS {item.amount.toLocaleString()}</span>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${item.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-medium">Total</span>
            <span className="text-white font-bold">GHS 383,290</span>
          </div>
        </CardContent>
      </Card>

      <Link href="/admin/transactions">
        <Button variant="outline" size="sm" className="gap-1"><ExternalLink className="h-3 w-3" /> View Transaction Logs</Button>
      </Link>
    </div>
  )
}
