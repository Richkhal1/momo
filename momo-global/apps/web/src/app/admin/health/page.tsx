'use client'

import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Activity, Database, Server, Wifi, Cpu, HardDrive, RefreshCw, Clock, Stethoscope } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

const services = [
  { name: 'API Gateway', status: 'operational', latency: '12ms', uptime: '99.99%', icon: Server },
  { name: 'Database (PostgreSQL)', status: 'operational', latency: '3ms', uptime: '99.97%', icon: Database },
  { name: 'Redis Cache', status: 'operational', latency: '1ms', uptime: '99.99%', icon: Activity },
  { name: 'Payment Gateway', status: 'operational', latency: '45ms', uptime: '99.94%', icon: Wifi },
  { name: 'Queue (BullMQ)', status: 'operational', latency: '5ms', uptime: '99.98%', icon: Activity },
  { name: 'Storage (S3)', status: 'operational', latency: '28ms', uptime: '99.99%', icon: HardDrive },
  { name: 'Auth Service', status: 'degraded', latency: '210ms', uptime: '98.76%', icon: Server },
  { name: 'Notification Service', status: 'operational', latency: '65ms', uptime: '99.91%', icon: Wifi },
]

export default function AdminHealthPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">System Health</h1>
          <p className="text-sm text-muted-foreground">Monitor platform infrastructure and services</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1" onClick={() => addToast({ type: 'info', title: 'Running diagnostics...' })}>
            <Stethoscope className="h-3 w-3" /> Run Diagnostics
          </Button>
          <Button size="sm" variant="outline" className="gap-1" onClick={() => addToast({ type: 'info', title: 'Refreshing health data...' })}>
            <RefreshCw className="h-3 w-3" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Services Up', value: '7/8', color: 'text-emerald-400', href: '/admin/health' },
          { label: 'Avg Latency', value: '46ms', color: 'text-white', href: '/admin/health' },
          { label: 'Avg Uptime (30d)', value: '99.82%', color: 'text-gold', href: '/admin/health' },
          { label: 'Last Incident', value: '12h ago', color: 'text-yellow-400', href: '/admin/health' },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
              <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </CardContent></Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-white">Services</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {services.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.name} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-white">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.latency} · {s.uptime} uptime</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={cn('h-2 w-2 rounded-full', s.status === 'operational' ? 'bg-emerald-400' : 'bg-yellow-400')} />
                  <span className="text-xs capitalize text-muted-foreground">{s.status}</span>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-sm"><Cpu className="h-4 w-4 text-muted-foreground" /> CPU Usage</div>
            <div className="mt-1 h-2 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: '34%' }} />
            </div>
            <p className="text-xs text-muted-foreground mt-1">34% — 8 vCPUs</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm"><Activity className="h-4 w-4 text-muted-foreground" /> Memory</div>
            <div className="mt-1 h-2 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full bg-gold" style={{ width: '62%' }} />
            </div>
            <p className="text-xs text-muted-foreground mt-1">62% — 16 GB RAM</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm"><HardDrive className="h-4 w-4 text-muted-foreground" /> Disk</div>
            <div className="mt-1 h-2 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full bg-blue-400" style={{ width: '41%' }} />
            </div>
            <p className="text-xs text-muted-foreground mt-1">41% — 200 GB SSD</p>
          </div>
        </CardContent>
      </Card>

      <Link href="/admin/providers">
        <Button variant="outline" size="sm">View Payment Provider Status</Button>
      </Link>
    </div>
  )
}
