'use client'

import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Smartphone, CreditCard, Building, Bitcoin, Wifi, RefreshCw, AlertTriangle, Stethoscope } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

const providers = [
  { name: 'MTN Mobile Money', icon: Smartphone, status: 'operational', uptime: '99.97%', latency: '120ms', lastIncident: '2025-06-18', color: 'text-yellow-400' },
  { name: 'Telecel Cash', icon: Wifi, status: 'operational', uptime: '99.89%', latency: '145ms', lastIncident: '2025-06-15', color: 'text-red-400' },
  { name: 'AirtelTigo Money', icon: Wifi, status: 'degraded', uptime: '98.12%', latency: '340ms', lastIncident: '2025-06-21', color: 'text-red-500' },
  { name: 'Visa Direct', icon: CreditCard, status: 'operational', uptime: '99.99%', latency: '85ms', lastIncident: '2025-04-02', color: 'text-blue-400' },
  { name: 'Mastercard Send', icon: CreditCard, status: 'operational', uptime: '99.98%', latency: '92ms', lastIncident: '2025-05-10', color: 'text-orange-400' },
  { name: 'Bank Transfer (GHIPSS)', icon: Building, status: 'operational', uptime: '99.91%', latency: '2.1s', lastIncident: '2025-06-12', color: 'text-emerald-400' },
  { name: 'Bitcoin (Lightning)', icon: Bitcoin, status: 'maintenance', uptime: '97.45%', latency: '1.8s', lastIncident: '2025-06-21', color: 'text-orange-400' },
]

export default function AdminProvidersPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Payment Providers</h1>
        <p className="text-sm text-muted-foreground">Monitor and manage payment processing partners</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-7">
        {[
          { label: 'Operational', value: '5', color: 'text-emerald-400' },
          { label: 'Degraded', value: '1', color: 'text-yellow-400' },
          { label: 'Maintenance', value: '1', color: 'text-blue-400' },
          { label: 'Down', value: '0', color: 'text-red-400' },
          { label: 'Avg Uptime', value: '99.3%', color: 'text-white' },
          { label: 'Avg Latency', value: '440ms', color: 'text-white' },
          { label: 'Total Volume', value: 'GHS 8.2M', color: 'text-gold' },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-3 text-center">
              <p className={cn('text-lg font-bold', stat.color)}>{stat.value}</p>
              <p className="text-[10px] text-muted-foreground truncate">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => {
          const Icon = p.icon
          return (
            <Card key={p.name} className={p.status === 'degraded' ? 'border-yellow-500/30' : p.status === 'maintenance' ? 'border-blue-500/30' : ''}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Icon className={cn('h-7 w-7', p.color)} />
                    <div>
                      <h3 className="font-semibold text-white text-sm">{p.name}</h3>
                      <Badge variant={p.status === 'operational' ? 'success' : p.status === 'degraded' ? 'warning' : 'info'} className="text-[10px]">{p.status}</Badge>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span>Uptime: <span className="text-white">{p.uptime}</span></span>
                  <span>Latency: <span className="text-white">{p.latency}</span></span>
                  <span className="col-span-2">Last incident: {p.lastIncident}</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex items-center gap-3">
        <Link href="/admin/health">
          <Button variant="outline" size="sm" className="gap-1"><Stethoscope className="h-3 w-3" /> Run Diagnostics</Button>
        </Link>
        <Button size="sm" className="gap-1" onClick={() => addToast({ type: 'info', title: 'Running batch health check...' })}>
          <RefreshCw className="h-3 w-3" /> Refresh All
        </Button>
      </div>
    </div>
  )
}
