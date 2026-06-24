'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Input } from '@/components/ui'
import { Search, Download, AlertCircle, ExternalLink, ArrowRightLeft } from 'lucide-react'
import { formatDate, cn } from '@/lib/utils'
import Link from 'next/link'

const recentTx = [
  { id: 'TXN-001', user: 'Kwame Asante', amount: 450.00, type: 'send', method: 'MTN Momo', status: 'completed', date: '2025-06-21T10:30:00Z' },
  { id: 'TXN-002', user: 'Ama Serwaa', amount: 1200.00, type: 'receive', method: 'Visa', status: 'completed', date: '2025-06-21T09:15:00Z' },
  { id: 'TXN-003', user: 'Yaw Mensah', amount: 75.50, type: 'send', method: 'Telecel Cash', status: 'pending', date: '2025-06-21T08:45:00Z' },
  { id: 'TXN-004', user: 'Efia Osei', amount: 3000.00, type: 'send', method: 'AirtelTigo Money', status: 'failed', date: '2025-06-20T16:30:00Z' },
  { id: 'TXN-005', user: 'Kofi Boateng', amount: 890.00, type: 'receive', method: 'MTN Momo', status: 'completed', date: '2025-06-20T14:00:00Z' },
  { id: 'TXN-006', user: 'Akua Pokuah', amount: 2200.00, type: 'send', method: 'Bank Transfer', status: 'pending', date: '2025-06-20T11:20:00Z' },
  { id: 'TXN-007', user: 'Nana Addo', amount: 150.00, type: 'send', method: 'MTN Momo', status: 'completed', date: '2025-06-19T18:10:00Z' },
  { id: 'TXN-008', user: 'Abena Owusu', amount: 5000.00, type: 'receive', method: 'Visa', status: 'completed', date: '2025-06-19T09:00:00Z' },
]

export default function AdminTransactionsPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  const filtered = recentTx.filter((tx) => {
    const ms = !search || tx.user.toLowerCase().includes(search.toLowerCase()) || tx.id.toLowerCase().includes(search.toLowerCase())
    const mf = !filter || tx.status === filter
    return ms && mf
  })

  const exportCsv = () => {
    const headers = ['ID', 'User', 'Amount', 'Type', 'Method', 'Status', 'Date']
    const rows = filtered.map((tx) => [tx.id, tx.user, `GHS ${tx.amount}`, tx.type, tx.method, tx.status, tx.date])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'transactions.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">All Transactions</h1>
          <p className="text-sm text-muted-foreground">Monitor and manage platform transactions</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1" onClick={exportCsv}>
            <Download className="h-3 w-3" /> Export
          </Button>
          <Link href="/admin/transactions/pending">
            <Button size="sm" className="gap-1">
              <AlertCircle className="h-3 w-3" /> Pending Approvals
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by user or transaction ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white">
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
            <Link href="/admin/analytics">
              <Button variant="outline" size="sm" className="gap-1"><ExternalLink className="h-3 w-3" /> Analytics</Button>
            </Link>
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
                <TableHead>Amount</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{tx.id}</TableCell>
                  <TableCell className="text-white font-medium">{tx.user}</TableCell>
                  <TableCell className="font-medium text-white">GHS {tx.amount.toFixed(2)}</TableCell>
                  <TableCell className="flex items-center gap-1">
                    <ArrowRightLeft className={cn('h-3 w-3', tx.type === 'send' ? 'text-red-400' : 'text-emerald-400')} />
                    <span className="text-xs capitalize">{tx.type}</span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{tx.method}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDate(tx.date)}</TableCell>
                  <TableCell>
                    <Badge variant={tx.status === 'completed' ? 'success' : tx.status === 'pending' ? 'warning' : 'error'}>{tx.status}</Badge>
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
