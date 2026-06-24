'use client'

import { useWallet, useInitiatePayment } from '@/hooks'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { initiatePaymentSchema, type InitiatePaymentFormData } from '@/lib/validations'
import { formatCurrency } from '@/lib/utils'
import { Send, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

export default function SendPaymentPage() {
  const { data: wallet } = useWallet()
  const initiatePayment = useInitiatePayment()

  const { register, handleSubmit, formState: { errors }, setValue } = useForm<InitiatePaymentFormData>({
    resolver: zodResolver(initiatePaymentSchema) as any,
  })

  const onSubmit = (data: InitiatePaymentFormData) => {
    initiatePayment.mutate(data)
  }

  const quickAmounts = [50, 100, 200, 500]

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href={ROUTES.PAYMENTS} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Payments
        </Link>
        <h1 className="text-2xl font-bold text-white">Send Money</h1>
        <p className="text-sm text-muted-foreground">Send money to mobile money users</p>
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
              <Label htmlFor="provider">Provider</Label>
              <select
                id="provider"
                className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                {...register('provider')}
              >
                <option value="">Select provider</option>
                <option value="MTN_MOMO">MTN MoMo</option>
                <option value="TELECEL_CASH">Telecel Cash</option>
                <option value="AIRTELTIGO_MONEY">AirtelTigo Money</option>
              </select>
              {errors.provider && <p className="text-xs text-red-400">{errors.provider.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" type="tel" placeholder="+233XXXXXXXXX" {...register('phone')} />
              {errors.phone && <p className="text-xs text-red-400">{errors.phone.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (GHS)</Label>
              <Input id="amount" type="number" step="0.01" min="0.01" placeholder="0.00" {...register('amount')} />
              {errors.amount && <p className="text-xs text-red-400">{errors.amount.message}</p>}
              <div className="flex flex-wrap gap-2 mt-2">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="px-3 py-1 text-xs rounded-md border border-white/10 text-muted-foreground hover:text-white hover:border-gold/30 transition-colors"
                    onClick={() => {
                      const input = document.getElementById('amount') as HTMLInputElement
                      if (input) { input.value = String(amt); setValue('amount', amt) }
                    }}
                  >
                    GHS {amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input id="description" placeholder="e.g., Payment for services" {...register('description')} />
            </div>

            <Button type="submit" className="w-full" disabled={initiatePayment.isPending} size="lg">
              {initiatePayment.isPending ? 'Processing...' : <><Send className="h-4 w-4 mr-2" /> Send Money</>}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
