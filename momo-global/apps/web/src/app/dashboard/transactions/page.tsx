'use client'

import { useTransactions } from '@/hooks'
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Badge, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { ArrowDown, ArrowUp, ArrowRight, Search, Filter } from 'lucide-react'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useState } from 'react'

export default function TransactionsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)

  const { data: txData, isLoading } = useTransactions({
    page,
    limit: 20,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(typeFilter ? { type: typeFilter } : {}),
  })

  const filtered = txData?.data?.filter((tx: any) =>
    !searchQuery || tx.reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tx.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <p className="text-sm text-muted-foreground">View all your financial activity</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by reference or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9 text-sm"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}
              className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white"
            >
              <option value="">All Types</option>
              <option value="DEPOSIT">Deposit</option>
              <option value="WITHDRAWAL">Withdrawal</option>
              <option value="TRANSFER">Transfer</option>
              <option value="CARD_TOPUP">Card Top-up</option>
              <option value="REFERRAL_REWARD">Referral Reward</option>
              <option value="REFUND">Refund</option>
              <option value="FEE">Fee</option>
              <option value="REVERSAL">Reversal</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
              <option value="REVERSED">Reversed</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1,2,3,4,5].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded bg-white/5" />
              ))}
            </div>
          ) : !filtered || filtered.length === 0 ? (
            <div className="text-center py-16">
              <Search className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No transactions found</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filtered.map((tx: any) => (
                <Link
                  key={tx.id}
                  href={ROUTES.TRANSACTION_DETAILS(tx.id)}
                  className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'p-2 rounded-lg',
                      tx.type === 'DEPOSIT' ? 'bg-emerald-500/10' :
                      tx.type === 'WITHDRAWAL' ? 'bg-red-500/10' :
                      tx.type === 'TRANSFER' ? 'bg-blue-500/10' :
                      'bg-white/5'
                    )}>
                      {tx.type === 'DEPOSIT' ? <ArrowDown className="h-4 w-4 text-emerald-400" /> :
                       tx.type === 'WITHDRAWAL' ? <ArrowUp className="h-4 w-4 text-red-400" /> :
                       tx.type === 'TRANSFER' ? <ArrowRight className="h-4 w-4 text-blue-400" /> :
                       <ArrowRight className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">{tx.description || tx.type}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(tx.createdAt)} · {tx.reference?.slice(0, 12)}...
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <Badge variant={
                      tx.status === 'SUCCESS' ? 'success' :
                      tx.status === 'PENDING' ? 'warning' :
                      tx.status === 'FAILED' ? 'error' : 'neutral'
                    } className="hidden sm:inline-flex">
                      {tx.status}
                    </Badge>
                    <span className={cn(
                      'text-sm font-semibold',
                      tx.type === 'DEPOSIT' ? 'text-emerald-400' :
                      tx.type === 'WITHDRAWAL' ? 'text-red-400' :
                      'text-white'
                    )}>
                      {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {txData?.meta && txData.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {txData.meta.page} of {txData.meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= txData.meta.totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
