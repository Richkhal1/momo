'use client'

import { useWallet, useTransactions } from '@/hooks'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Input } from '@/components/ui'
import { Wallet as WalletIcon, ArrowUp, ArrowDown, ArrowRight, Plus, Search, Download } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useState } from 'react'

export default function WalletPage() {
  const { data: wallet, isLoading } = useWallet()
  const [searchQuery, setSearchQuery] = useState('')
  const { data: transactions } = useTransactions({ limit: 20 })

  const filteredTransactions = transactions?.data?.filter((tx: any) =>
    !searchQuery || tx.reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tx.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Wallet</h1>
          <p className="text-sm text-muted-foreground">Manage your balance and transactions</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={ROUTES.WALLET_WITHDRAW}>
            <Button variant="outline" className="gap-2">
              <ArrowUp className="h-4 w-4" />
              Withdraw
            </Button>
          </Link>
          <Link href={ROUTES.WALLET_DEPOSIT}>
            <Button className="gap-2">
              <ArrowDown className="h-4 w-4" />
              Deposit
            </Button>
          </Link>
        </div>
      </div>

      <Card className="bg-gradient-to-br from-gold/10 to-midnight border-gold/20">
        <CardContent className="p-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
              {isLoading ? (
                <div className="h-10 w-48 animate-pulse rounded bg-white/10" />
              ) : (
                <h2 className="text-4xl font-bold text-white">{formatCurrency(wallet?.balance ?? 0)}</h2>
              )}
              <div className="flex items-center gap-4 mt-4 text-sm">
                <span className="text-muted-foreground">Daily limit: {formatCurrency(wallet?.dailyLimit ?? 50000)}</span>
                <span className="text-muted-foreground">Monthly: {formatCurrency(wallet?.monthlyLimit ?? 500000)}</span>
              </div>
            </div>
            <div className="p-3 rounded-full bg-gold/20">
              <WalletIcon className="h-8 w-8 text-gold" />
            </div>
          </div>
          <div className="flex items-center gap-4 mt-6">
            <div className="flex items-center gap-2">
              <span className="text-xs text-emerald-400">●</span>
              <span className="text-xs text-muted-foreground">{wallet?.isActive ? 'ACTIVE' : 'INACTIVE'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Transaction History</CardTitle>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-48 pl-9 text-sm"
              />
            </div>
            <Button variant="ghost" size="icon">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!transactions || transactions.data?.length === 0 ? (
            <div className="text-center py-12">
              <WalletIcon className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No transactions yet</p>
              <Link href={ROUTES.WALLET_DEPOSIT}>
                <Button variant="outline" size="sm" className="mt-3">Make your first deposit</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredTransactions?.map((tx: any) => (
                <Link
                  key={tx.id}
                  href={ROUTES.TRANSACTION_DETAILS(tx.id)}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors"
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
                      <p className="text-sm text-white font-medium">
                        {tx.type === 'DEPOSIT' ? 'Deposit' :
                         tx.type === 'WITHDRAWAL' ? 'Withdrawal' :
                         tx.type === 'TRANSFER' ? 'Transfer' :
                         tx.type === 'CARD_TOPUP' ? 'Card Top-up' :
                         tx.type}
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <Badge variant={
                      tx.status === 'SUCCESS' ? 'success' :
                      tx.status === 'PENDING' ? 'warning' :
                      tx.status === 'FAILED' ? 'error' : 'neutral'
                    }>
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
    </div>
  )
}
