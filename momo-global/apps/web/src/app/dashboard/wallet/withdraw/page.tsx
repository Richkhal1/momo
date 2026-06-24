'use client'

import { useWallet, useWithdrawal } from '@/hooks'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { withdrawalSchema, type WithdrawalFormData } from '@/lib/validations'
import { formatCurrency } from '@/lib/utils'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

export default function WithdrawPage() {
  const { data: wallet } = useWallet()
  const withdraw = useWithdrawal()

  const { register, handleSubmit, formState: { errors } } = useForm<WithdrawalFormData>({
    resolver: zodResolver(withdrawalSchema) as any,
  })

  const onSubmit = (data: WithdrawalFormData) => {
    withdraw.mutate(data)
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href={ROUTES.WALLET} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Wallet
        </Link>
        <h1 className="text-2xl font-bold text-white">Withdraw Funds</h1>
        <p className="text-sm text-muted-foreground">Withdraw money from your wallet to mobile money or bank</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Available Balance</CardTitle>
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="destinationType">Destination</Label>
              <select
                id="destinationType"
                className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                {...register('destinationType')}
              >
                <option value="">Select destination</option>
                <option value="MOMO">Mobile Money</option>
                <option value="BANK">Bank Account</option>
              </select>
              {errors.destinationType && <p className="text-xs text-red-400">{errors.destinationType.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="momoMsisdn">Mobile Money Number</Label>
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
                placeholder="e.g., Withdrawal for expenses"
                {...register('description')}
              />
            </div>

            <Button type="submit" className="w-full" disabled={withdraw.isPending} size="lg">
              {withdraw.isPending ? 'Processing...' : 'Withdraw Now'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
