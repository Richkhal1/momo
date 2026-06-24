'use client'

import { useWallet, useTransactions } from '@/hooks'
import { useCards } from '@/hooks'
import { Card, CardHeader, CardTitle, CardContent, Button } from '@/components/ui'
import { Wallet, CreditCard, ArrowUp, ArrowDown, TrendingUp, ArrowRight, RefreshCw } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

export default function DashboardPage() {
  const { data: wallet, isLoading: walletLoading } = useWallet()
  const { data: transactions } = useTransactions({ limit: 5 })
  const { data: cards } = useCards()

  const stats = [
    {
      label: 'Wallet Balance',
      value: walletLoading ? '...' : formatCurrency(wallet?.balance ?? 0),
      icon: Wallet,
      color: 'text-gold',
      bg: 'bg-gold/10',
      href: ROUTES.WALLET,
    },
    {
      label: 'Total Cards',
      value: cards?.length ?? 0,
      icon: CreditCard,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      href: ROUTES.CARDS,
    },
    {
      label: 'Income (30d)',
      value: formatCurrency(0),
      icon: TrendingUp,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      href: ROUTES.TRANSACTIONS,
    },
    {
      label: 'Expenses (30d)',
      value: formatCurrency(0),
      icon: ArrowDown,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      href: ROUTES.TRANSACTIONS,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your financial activity</p>
        </div>
        <Link href={ROUTES.WALLET_DEPOSIT}>
          <Button className="gap-2">
            <ArrowUp className="h-4 w-4" />
            Fund Wallet
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.label} href={stat.href}>
              <Card className="hover:border-gold/20 transition-colors cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className={cn('p-2 rounded-lg', stat.bg)}>
                      <Icon className={cn('h-5 w-5', stat.color)} />
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="mt-4 text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
            <Link href={ROUTES.TRANSACTIONS}>
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!transactions || transactions.data?.length === 0 ? (
              <div className="text-center py-8">
                <RefreshCw className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No transactions yet</p>
                <Link href={ROUTES.WALLET_DEPOSIT}>
                  <Button variant="outline" size="sm" className="mt-3">Make your first deposit</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.data?.map((tx: any) => (
                  <Link
                    key={tx.id}
                    href={ROUTES.TRANSACTION_DETAILS(tx.id)}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'p-2 rounded-lg',
                        tx.type === 'DEPOSIT' ? 'bg-emerald-500/10' : tx.type === 'WITHDRAWAL' ? 'bg-red-500/10' : 'bg-blue-500/10',
                      )}>
                        {tx.type === 'DEPOSIT' ? <ArrowDown className="h-4 w-4 text-emerald-400" /> : tx.type === 'WITHDRAWAL' ? <ArrowUp className="h-4 w-4 text-red-400" /> : <ArrowRight className="h-4 w-4 text-blue-400" />}
                      </div>
                      <div>
                        <p className="text-sm text-white font-medium">{tx.description || tx.type}</p>
                        <p className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className={cn(
                      'text-sm font-semibold',
                      tx.type === 'DEPOSIT' ? 'text-emerald-400' : tx.type === 'WITHDRAWAL' ? 'text-red-400' : 'text-white',
                    )}>
                      {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Your Cards</CardTitle>
            <Link href={ROUTES.CARDS_NEW}>
              <Button variant="outline" size="sm">+ New Card</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!cards || cards.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No cards yet</p>
                <Link href={ROUTES.CARDS_NEW}>
                  <Button variant="outline" size="sm" className="mt-3">Create your first card</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {cards.slice(0, 3).map((card: any) => (
                  <Link
                    key={card.id}
                    href={ROUTES.CARD_DETAILS(card.id)}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-gold/10">
                        <CreditCard className="h-4 w-4 text-gold" />
                      </div>
                      <div>
                        <p className="text-sm text-white font-medium">{card.name || card.cardType}</p>
                        <p className="text-xs text-muted-foreground">{card.maskedPan || '****'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white">{formatCurrency(card.balance ?? 0)}</p>
                      <span className={cn(
                        'text-xs',
                        card.status === 'ACTIVE' ? 'text-emerald-400' : card.status === 'FROZEN' ? 'text-yellow-400' : 'text-muted-foreground',
                      )}>
                        {card.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
