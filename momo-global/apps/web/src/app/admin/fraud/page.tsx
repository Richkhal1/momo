'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Input } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Search, Shield, AlertTriangle, Eye } from 'lucide-react'
import Link from 'next/link'

const fraudFlags = [
  { id: 'FR001', user: 'Kwame Asante', type: 'Velocity Check', severity: 'high', status: 'investigating', date: '2025-06-21', amount: 0, description: '10+ transactions in 5 minutes' },
  { id: 'FR002', user: 'Unknown', type: 'Suspicious Login', severity: 'critical', status: 'blocked', date: '2025-06-21', amount: 0, description: 'Login from IP in 3 different countries in 1 hour' },
  { id: 'FR003', user: 'Ama Serwaa', type: 'Unusual Amount', severity: 'medium', status: 'review', date: '2025-06-20', amount: 15000, description: 'Single transaction exceeds normal pattern by 10x' },
  { id: 'FR004', user: 'Yaw Mensah', type: 'New Device', severity: 'low', status: 'monitoring', date: '2025-06-19', amount: 0, description: 'Login from unrecognized device' },
  { id: 'FR005', user: 'Efia Osei', type: 'Chargeback Risk', severity: 'high', status: 'investigating', date: '2025-06-18', amount: 2500, description: '3 chargebacks in 7 days' },
  { id: 'FR006', user: 'Kofi Boateng', type: 'KYC Document Anomaly', severity: 'critical', status: 'pending', date: '2025-06-17', amount: 0, description: 'ID document appears digitally altered' },
]

export default function AdminFraudPage() {
  const [search, setSearch] = useState('')
  const addToast = useUIStore((s) => s.addToast)

  const filtered = fraudFlags.filter((f) =>
    !search || f.user.toLowerCase().includes(search.toLowerCase()) || f.id.toLowerCase().includes(search.toLowerCase()) || f.type.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fraud Detection & Prevention</h1>
        <p className="text-sm text-muted-foreground">Monitor suspicious activity and potential fraud across the platform</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Link href="/admin/fraud">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-red-400">18</p>
            <p className="text-sm text-muted-foreground">Active Flags</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/fraud">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-orange-400">4</p>
            <p className="text-sm text-muted-foreground">Critical</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/users">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-yellow-400">12</p>
            <p className="text-sm text-muted-foreground">Under Investigation</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/support">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-emerald-400">98.5%</p>
            <p className="text-sm text-muted-foreground">Fraud-Free Rate</p>
          </CardContent></Card>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search flags..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
            </div>
            <Link href="/admin/rbac"><Button variant="outline" size="sm" className="gap-1"><Shield className="h-3 w-3" /> Security Rules</Button></Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((flag) => (
                <TableRow key={flag.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{flag.id}</TableCell>
                  <TableCell className="text-white font-medium">{flag.user}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{flag.type}</TableCell>
                  <TableCell className="text-muted-foreground">{flag.amount ? `GHS ${flag.amount.toLocaleString()}` : '—'}</TableCell>
                  <TableCell>
                    <Badge variant={flag.severity === 'critical' ? 'error' : flag.severity === 'high' ? 'error' : flag.severity === 'medium' ? 'warning' : 'info'}>
                      {flag.severity}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={flag.status === 'blocked' ? 'error' : flag.status === 'investigating' ? 'warning' : flag.status === 'review' ? 'info' : 'neutral'}>
                      {flag.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'info', title: `Investigating ${flag.id}` })}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-emerald-400" onClick={() => addToast({ type: 'success', title: `${flag.id} resolved` })}>
                        Resolve
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
