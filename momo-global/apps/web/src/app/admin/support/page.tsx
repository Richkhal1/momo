'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Input, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Search, MessageSquare, CheckCircle, AlertCircle, Clock, ExternalLink } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'

const tickets = [
  { id: 'TKT-001', user: 'Kwame Asante', subject: 'Failed transaction — funds deducted', priority: 'high', status: 'open', date: '2025-06-21T10:30:00Z', category: 'transaction' },
  { id: 'TKT-002', user: 'Ama Serwaa', subject: 'Unable to link bank account', priority: 'medium', status: 'in-progress', date: '2025-06-21T09:00:00Z', category: 'technical' },
  { id: 'TKT-003', user: 'Akua Pokuah', subject: 'Account temporarily suspended', priority: 'critical', status: 'open', date: '2025-06-20T16:00:00Z', category: 'account' },
  { id: 'TKT-004', user: 'Kofi Boateng', subject: 'Incorrect charge on card transaction', priority: 'low', status: 'resolved', date: '2025-06-19T14:30:00Z', category: 'billing' },
  { id: 'TKT-005', user: 'Efia Osei', subject: 'KYC document rejected — unclear photo', priority: 'medium', status: 'open', date: '2025-06-19T11:45:00Z', category: 'kyc' },
  { id: 'TKT-006', user: 'Yaw Mensah', subject: 'Merchant settlement delayed', priority: 'high', status: 'in-progress', date: '2025-06-18T08:20:00Z', category: 'merchant' },
  { id: 'TKT-007', user: 'Nana Addo', subject: 'Change registered phone number', priority: 'low', status: 'resolved', date: '2025-06-17T15:10:00Z', category: 'account' },
  { id: 'TKT-008', user: 'Kojo Asare', subject: 'Suspicious activity alert', priority: 'critical', status: 'open', date: '2025-06-17T07:30:00Z', category: 'security' },
]

export default function AdminSupportPage() {
  const [search, setSearch] = useState('')
  const addToast = useUIStore((s) => s.addToast)

  const filtered = tickets.filter((t) =>
    !search || t.user.toLowerCase().includes(search.toLowerCase()) || t.id.toLowerCase().includes(search.toLowerCase()) || t.subject.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Support Tickets</h1>
        <p className="text-sm text-muted-foreground">Manage customer support requests and inquiries</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Link href="/admin/support">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-red-400">23</p>
            <p className="text-sm text-muted-foreground">Open Tickets</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/support">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-yellow-400">8</p>
            <p className="text-sm text-muted-foreground">In Progress</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/support">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-emerald-400">112</p>
            <p className="text-sm text-muted-foreground">Resolved (24h)</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/support">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-white">4.8</p>
            <p className="text-sm text-muted-foreground">Avg Rating</p>
          </CardContent></Card>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tickets..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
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
                <TableHead>Subject</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{t.id}</TableCell>
                  <TableCell className="text-white font-medium">{t.user}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[240px] truncate">{t.subject}</TableCell>
                  <TableCell><Badge variant={t.priority === 'critical' ? 'error' : t.priority === 'high' ? 'error' : t.priority === 'medium' ? 'warning' : 'neutral'}>{t.priority}</Badge></TableCell>
                  <TableCell>
                    <Badge variant={t.status === 'open' ? 'error' : t.status === 'in-progress' ? 'info' : 'success'}>{t.status}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDate(t.date)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'info', title: `Viewing ${t.id}` })}>
                        <MessageSquare className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-emerald-400" onClick={() => addToast({ type: 'success', title: `${t.id} marked resolved` })}>
                        <CheckCircle className="h-4 w-4" />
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
