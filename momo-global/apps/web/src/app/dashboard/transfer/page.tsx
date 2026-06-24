'use client'

import { useWallet, useTransfer } from '@/hooks'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { transferSchema, type TransferFormData } from '@/lib/validations'
import { formatCurrency } from '@/lib/utils'
import { SendHorizontal, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

export default function TransferPage() {
  const { data: wallet } = useWallet()
  const transfer = useTransfer()

  const { register, handleSubmit, formState: { errors } } = useForm<TransferFormData>({
    resolver: zodResolver(transferSchema) as any,
  })

  const onSubmit = (data: TransferFormData) => {
    transfer.mutate(data)
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Transfer</h1>
        <p className="text-sm text-muted-foreground">Send money to another wallet</p>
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
              <Label htmlFor="recipientWalletId">Recipient Wallet ID</Label>
              <Input id="recipientWalletId" placeholder="Enter wallet ID" {...register('recipientWalletId')} />
              {errors.recipientWalletId && <p className="text-xs text-red-400">{errors.recipientWalletId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (GHS)</Label>
              <Input id="amount" type="number" step="0.01" min="1" placeholder="0.00" {...register('amount')} />
              {errors.amount && <p className="text-xs text-red-400">{errors.amount.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input id="description" placeholder="What's this for?" {...register('description')} />
            </div>

            <Button type="submit" className="w-full" disabled={transfer.isPending} size="lg">
              {transfer.isPending ? 'Processing...' : 'Send Transfer'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
