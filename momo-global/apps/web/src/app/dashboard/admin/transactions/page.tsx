'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Input, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Search, Filter } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

const sampleTransactions = [
  { id: 'TXN001', user: 'Kwame Asante', amount: 2500, type: 'DEPOSIT', status: 'SUCCESS', date: '2025-06-21T10:30:00Z', reference: 'REF-001' },
  { id: 'TXN002', user: 'Ama Serwaa', amount: 500, type: 'WITHDRAWAL', status: 'PENDING', date: '2025-06-21T09:15:00Z', reference: 'REF-002' },
  { id: 'TXN003', user: 'Yaw Mensah', amount: 1200, type: 'TRANSFER', status: 'SUCCESS', date: '2025-06-20T14:00:00Z', reference: 'REF-003' },
  { id: 'TXN004', user: 'Efia Osei', amount: 8000, type: 'DEPOSIT', status: 'FAILED', date: '2025-06-20T11:45:00Z', reference: 'REF-004' },
  { id: 'TXN005', user: 'Kofi Boateng', amount: 350, type: 'CARD_TOPUP', status: 'SUCCESS', date: '2025-06-19T16:20:00Z', reference: 'REF-005' },
]

export default function AdminTransactionsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const filtered = sampleTransactions.filter((tx) => {
    const matchesSearch = !search || tx.reference.toLowerCase().includes(search.toLowerCase()) || tx.user.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = !statusFilter || tx.status === statusFilter
    const matchesType = !typeFilter || tx.type === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <p className="text-sm text-muted-foreground">Monitor all platform transactions</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by reference or user..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
            </div>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white">
              <option value="">All Types</option>
              <option value="DEPOSIT">Deposit</option>
              <option value="WITHDRAWAL">Withdrawal</option>
              <option value="TRANSFER">Transfer</option>
              <option value="CARD_TOPUP">Card Top-up</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white">
              <option value="">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="text-xs font-mono text-white">{tx.reference}</TableCell>
                  <TableCell className="text-white">{tx.user}</TableCell>
                  <TableCell className="text-muted-foreground">{tx.type}</TableCell>
                  <TableCell className="text-white font-medium">{formatCurrency(tx.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={tx.status === 'SUCCESS' ? 'success' : tx.status === 'PENDING' ? 'warning' : 'error'}>{tx.status}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{formatDate(tx.date)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
