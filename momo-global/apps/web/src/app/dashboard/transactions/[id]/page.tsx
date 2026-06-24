'use client'

import { useTransaction, useReverseTransaction } from '@/hooks'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogClose, Input, Label } from '@/components/ui'
import { ArrowLeft, ArrowDown, ArrowUp, ArrowRight, RotateCcw } from 'lucide-react'
import { formatCurrency, formatDate, getStatusColor, cn } from '@/lib/utils'
import { useForm } from 'react-hook-form'
import { useState } from 'react'

export default function TransactionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [reversalReason, setReversalReason] = useState('')

  const { data: tx, isLoading } = useTransaction(id)
  const reverseTx = useReverseTransaction()

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-white/10" />
        <div className="h-64 animate-pulse rounded-xl bg-white/10" />
      </div>
    )
  }

  if (!tx) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-lg text-white">Transaction not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/dashboard/transactions')}>Back</Button>
      </div>
    )
  }

  const handleReversal = () => {
    if (!reversalReason.trim()) return
    reverseTx.mutate({ id: tx.id, reason: reversalReason })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={() => router.back()} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <Card>
        <CardContent className="p-8">
          <div className="text-center mb-6">
            <div className={cn(
              'inline-flex p-4 rounded-full mb-4',
              tx.type === 'DEPOSIT' ? 'bg-emerald-500/10' :
              tx.type === 'WITHDRAWAL' ? 'bg-red-500/10' :
              'bg-blue-500/10'
            )}>
              {tx.type === 'DEPOSIT' ? <ArrowDown className="h-8 w-8 text-emerald-400" /> :
               tx.type === 'WITHDRAWAL' ? <ArrowUp className="h-8 w-8 text-red-400" /> :
               <ArrowRight className="h-8 w-8 text-blue-400" />}
            </div>
            <h1 className="text-2xl font-bold text-white">{tx.description || tx.type}</h1>
            <div className="mt-2">
              <Badge variant={tx.status === 'SUCCESS' ? 'success' : tx.status === 'PENDING' ? 'warning' : 'error'}>
                {tx.status}
              </Badge>
            </div>
          </div>

          <div className={cn(
            'text-center text-4xl font-bold mb-8',
            tx.type === 'DEPOSIT' ? 'text-emerald-400' :
            tx.type === 'WITHDRAWAL' ? 'text-red-400' :
            'text-white'
          )}>
            {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
          </div>

          <div className="space-y-4">
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Reference</span>
              <span className="text-sm text-white font-mono">{tx.reference}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Type</span>
              <span className="text-sm text-white">{tx.type}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Date</span>
              <span className="text-sm text-white">{formatDate(tx.createdAt)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Fee</span>
              <span className="text-sm text-white">{formatCurrency(tx.feeAmount)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Provider Ref</span>
              <span className="text-sm text-white font-mono">{tx.providerRef || 'N/A'}</span>
            </div>
            {tx.metadata && Object.keys(tx.metadata).length > 0 && (
              <div className="py-2">
                <span className="text-sm text-muted-foreground block mb-2">Metadata</span>
                <pre className="text-xs text-white/60 bg-midnight-light rounded-lg p-3 overflow-x-auto">
                  {JSON.stringify(tx.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {tx.status === 'SUCCESS' && (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full gap-2">
              <RotateCcw className="h-4 w-4" />
              Reverse Transaction
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reverse Transaction</DialogTitle>
              <DialogDescription>This will create a reversal entry. Are you sure?</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for reversal</Label>
                <Input
                  id="reason"
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="Explain why..."
                />
              </div>
              <div className="flex items-center gap-3 justify-end">
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleReversal}
                  disabled={reverseTx.isPending || !reversalReason.trim()}
                >
                  {reverseTx.isPending ? 'Reversing...' : 'Confirm Reversal'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
