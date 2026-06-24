'use client'

import { useCard, useCardBalance, useCardTransactions, useFreezeCard, useUnfreezeCard, useTerminateCard, useTopUpCard } from '@/hooks'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogClose, Tabs, TabsList, TabsTrigger, TabsContent, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { CreditCard, ArrowLeft, Snowflake, Sun, XCircle, Plus, Eye, EyeOff, Copy } from 'lucide-react'
import { formatCurrency, formatDate, maskCardNumber } from '@/lib/utils'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { fundCardSchema, type FundCardFormData } from '@/lib/validations'
import { cn } from '@/lib/utils'
import { useState } from 'react'

export default function CardDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const { data: card, isLoading } = useCard(id)
  const { data: balance } = useCardBalance(id)
  const { data: txData } = useCardTransactions(id)
  const freezeCard = useFreezeCard()
  const unfreezeCard = useUnfreezeCard()
  const terminateCard = useTerminateCard()
  const topUpCard = useTopUpCard()

  const [showPan, setShowPan] = useState(false)
  const [showCvv, setShowCvv] = useState(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FundCardFormData>({
    resolver: zodResolver(fundCardSchema) as any,
  })

  const onTopUp = (data: FundCardFormData) => {
    topUpCard.mutate({ id, ...data }, { onSuccess: () => reset() })
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-white/10" />
        <div className="h-48 animate-pulse rounded-xl bg-white/10" />
      </div>
    )
  }

  if (!card) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
        <h2 className="text-lg font-medium text-white">Card not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/dashboard/cards')}>Back to Cards</Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => router.push('/dashboard/cards')} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        Back to Cards
      </button>

      <div className="relative h-52 rounded-xl bg-gradient-to-br from-gold/30 via-midnight-light to-midnight border border-white/10 p-6 flex flex-col justify-between overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gold/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <CreditCard className="h-8 w-8 text-gold" />
            <Badge variant={
              card.status === 'ACTIVE' ? 'success' :
              card.status === 'FROZEN' ? 'warning' : 'neutral'
            }>{card.status}</Badge>
          </div>
          <div className="text-white font-bold text-2xl">{formatCurrency(balance?.balance ?? card.balance)}</div>
        </div>
        <div className="relative z-10">
          <p className="text-white/60 text-sm font-mono tracking-widest">
            {showPan ? card.maskedPan?.replace(/\*/g, '•') : card.maskedPan}
          </p>
          <div className="flex items-center gap-4 mt-2">
            <p className="text-xs text-white/40">Expires {new Date(card.expiresAt).toLocaleDateString('en-US', { month: '2-digit', year: '2-digit' })}</p>
            <button
              onClick={() => setShowPan(!showPan)}
              className="text-gold hover:text-gold/80 text-xs flex items-center gap-1"
            >
              {showPan ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {showPan ? 'Hide' : 'Show'} PAN
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {card.status === 'ACTIVE' ? (
          <Button variant="outline" className="gap-2" onClick={() => freezeCard.mutate(id)} disabled={freezeCard.isPending}>
            <Snowflake className="h-4 w-4" />
            Freeze Card
          </Button>
        ) : card.status === 'FROZEN' ? (
          <Button variant="outline" className="gap-2" onClick={() => unfreezeCard.mutate(id)} disabled={unfreezeCard.isPending}>
            <Sun className="h-4 w-4" />
            Unfreeze Card
          </Button>
        ) : null}

        <Dialog>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Top Up
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Top Up Card</DialogTitle>
              <DialogDescription>Add funds to this card from your wallet</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onTopUp)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (GHS)</Label>
                <Input id="amount" type="number" step="0.01" min="1" placeholder="0.00" {...register('amount')} />
                {errors.amount && <p className="text-xs text-red-400">{errors.amount.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Input id="description" placeholder="e.g., Shopping funds" {...register('description')} />
              </div>
              <Button type="submit" className="w-full" disabled={topUpCard.isPending}>
                {topUpCard.isPending ? 'Processing...' : 'Top Up'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" className="gap-2 ml-auto">
              <XCircle className="h-4 w-4" />
              Terminate
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Terminate Card</DialogTitle>
              <DialogDescription>This action cannot be undone. Any remaining balance will be returned to your wallet.</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-3 justify-end">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button variant="destructive" onClick={() => terminateCard.mutate(id, { onSuccess: () => router.push('/dashboard/cards') })} disabled={terminateCard.isPending}>
                {terminateCard.isPending ? 'Terminating...' : 'Confirm Terminate'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>
        <TabsContent value="transactions">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {txData?.data?.map((tx: any) => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(tx.createdAt)}</TableCell>
                      <TableCell className="text-sm text-white">{tx.description || 'Transaction'}</TableCell>
                      <TableCell className={cn('text-sm font-medium', tx.amount > 0 ? 'text-emerald-400' : 'text-red-400')}>
                        {tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={tx.status === 'COMPLETED' ? 'success' : tx.status === 'PENDING' ? 'warning' : 'error'}>
                          {tx.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!txData?.data || txData.data.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No transactions yet</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="details">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Card Type</p>
                  <p className="text-sm text-white">{card.cardType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Brand</p>
                  <p className="text-sm text-white">{card.brand || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Currency</p>
                  <p className="text-sm text-white">{card.currency}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Spending Limit</p>
                  <p className="text-sm text-white">{card.spendingLimit ? formatCurrency(card.spendingLimit) : 'Unlimited'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Monthly Limit</p>
                  <p className="text-sm text-white">{card.monthlyLimit ? formatCurrency(card.monthlyLimit) : 'Unlimited'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Issued</p>
                  <p className="text-sm text-white">{formatDate(card.issuedAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
