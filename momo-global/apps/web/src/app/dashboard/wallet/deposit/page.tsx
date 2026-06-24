'use client'

import { useWallet, useDeposit, usePaymentProviders } from '@/hooks'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { depositSchema, type DepositFormData } from '@/lib/validations'
import { formatCurrency } from '@/lib/utils'
import { ArrowDown, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

export default function DepositPage() {
  const { data: wallet } = useWallet()
  const { data: providers } = usePaymentProviders()
  const deposit = useDeposit()

  const { register, handleSubmit, formState: { errors } } = useForm<DepositFormData>({
    resolver: zodResolver(depositSchema) as any,
  })

  const onSubmit = (data: DepositFormData) => {
    deposit.mutate(data)
  }

  const quickAmounts = [50, 100, 200, 500, 1000, 5000]

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href={ROUTES.WALLET} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Wallet
        </Link>
        <h1 className="text-2xl font-bold text-white">Deposit Funds</h1>
        <p className="text-sm text-muted-foreground">Add money to your wallet via mobile money</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Current Balance</CardTitle>
          <CardDescription className="text-2xl font-bold text-white">{formatCurrency(wallet?.balance ?? 0)}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (GHS)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="1"
                placeholder="0.00"
                {...register('amount')}
              />
              {errors.amount && <p className="text-xs text-red-400">{errors.amount.message}</p>}
              <div className="flex flex-wrap gap-2 mt-2">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="px-3 py-1 text-xs rounded-md border border-white/10 text-muted-foreground hover:text-white hover:border-gold/30 transition-colors"
                    onClick={() => {
                      const input = document.getElementById('amount') as HTMLInputElement
                      if (input) input.value = String(amt)
                    }}
                  >
                    GHS {amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="provider">Payment Provider</Label>
              <select
                id="provider"
                className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                {...register('provider')}
              >
                <option value="">Select provider</option>
                {providers?.map((p: any) => (
                  <option key={p.provider} value={p.provider}>{p.name}</option>
                ))}
              </select>
              {errors.provider && <p className="text-xs text-red-400">{errors.provider.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="momoMsisdn">Mobile Money Number (optional)</Label>
              <Input
                id="momoMsisdn"
                type="tel"
                placeholder="+233XXXXXXXXX"
                {...register('momoMsisdn')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input
                id="description"
                placeholder="e.g., Deposit for shopping"
                {...register('description')}
              />
            </div>

            <Button type="submit" className="w-full" disabled={deposit.isPending} size="lg">
              {deposit.isPending ? 'Processing...' : 'Deposit Now'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
