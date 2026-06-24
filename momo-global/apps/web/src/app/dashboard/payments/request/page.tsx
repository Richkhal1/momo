'use client'

import { useUIStore } from '@/stores'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { ChevronLeft, HandCoins } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useState } from 'react'

export default function RequestPaymentPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    addToast({ type: 'info', title: 'Request submitted', description: `Request for GHS ${amount} from ${phone}` })
    setPhone('')
    setAmount('')
    setDescription('')
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href={ROUTES.PAYMENTS} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Payments
        </Link>
        <h1 className="text-2xl font-bold text-white">Request Payment</h1>
        <p className="text-sm text-muted-foreground">Request money from someone</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Payer Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+233XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (GHS)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="1"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input
                id="description"
                placeholder="What's it for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              <HandCoins className="h-4 w-4 mr-2" />
              Submit Request
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
