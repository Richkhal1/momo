'use client'

import { usePaymentStatus } from '@/hooks'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { ArrowLeft, Send, RefreshCw } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ROUTES } from '@/lib/constants'

export default function PaymentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const { data: payment, isLoading, isRefetching } = usePaymentStatus(id)

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-white/10" />
        <div className="h-64 animate-pulse rounded-xl bg-white/10" />
      </div>
    )
  }

  if (!payment) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <Send className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
        <h2 className="text-lg font-medium text-white">Payment not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.push(ROUTES.PAYMENTS_HISTORY)}>Back</Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={() => router.push(ROUTES.PAYMENTS_HISTORY)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        Back to History
      </button>

      <Card>
        <CardContent className="p-8">
          <div className="text-center mb-6">
            <div className="inline-flex p-4 rounded-full bg-gold/10 mb-4">
              <Send className="h-8 w-8 text-gold" />
            </div>
            <h1 className="text-2xl font-bold text-white">Payment</h1>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Badge variant={payment.status === 'SUCCESS' ? 'success' : payment.status === 'PENDING' ? 'warning' : 'error'}>
                {payment.status}
              </Badge>
              {isRefetching && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
            </div>
          </div>

          <div className="text-center text-4xl font-bold text-white mb-8">
            {formatCurrency((payment as any).amount ?? 0)}
          </div>

          <div className="space-y-4">
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Reference</span>
              <span className="text-sm text-white font-mono">{(payment as any).reference || id}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Provider</span>
              <span className="text-sm text-white">{(payment as any).provider || 'N/A'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Provider Ref</span>
              <span className="text-sm text-white font-mono">{(payment as any).providerRef || 'N/A'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-sm text-muted-foreground">Date</span>
              <span className="text-sm text-white">{(payment as any).createdAt ? formatDate((payment as any).createdAt) : 'N/A'}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
