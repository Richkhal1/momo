'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { useAuthStore } from '@/stores'
import { ChevronLeft, CheckCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { ROUTES, API_BASE_URL } from '@/lib/constants'

const PROVIDERS = [
  { value: 'MTN_MOMO', label: 'MTN MoMo' },
  { value: 'TELECEL_CASH', label: 'Telecel Cash' },
  { value: 'AIRTELTIGO_MONEY', label: 'AirtelTigo Money' },
] as const

export default function DepositPage() {
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState(user?.phone || '')
  const [provider, setProvider] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string; reference?: string } | null>(null)

  const authHeaders = { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }

  const handleDeposit = async () => {
    setResult(null)
    if (!amount || !phone || !provider) return
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}/wallet/deposits`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          amount: Number(amount),
          provider,
          momoMsisdn: phone,
          description: `Deposit via ${provider}`,
          autoConfirm: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Deposit failed')
      setResult({ type: 'success', message: `GHS ${amount} deposited successfully! (Reference: ${data.reference})` })
    } catch (err: any) {
      setResult({ type: 'error', message: err.message || 'Something went wrong' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href={ROUTES.WALLET} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Wallet
        </Link>
        <h1 className="text-2xl font-bold text-white">Deposit via Mobile Money</h1>
        <p className="text-sm text-muted-foreground">Add funds using your local mobile money network</p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (GHS)</Label>
            <Input
              id="amount"
              type="number"
              min="1"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">MoMo Phone Number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+233XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <select
              id="provider"
              className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              disabled={loading}
            >
              <option value="">Select provider</option>
              {PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            className="w-full"
            size="lg"
            disabled={loading || !amount || !phone || !provider}
            onClick={handleDeposit}
          >
            {loading ? 'Processing...' : 'Deposit'}
          </Button>

          {result && (
            <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
              result.type === 'success' ? 'bg-green-900/30 text-green-300' : 'bg-red-900/30 text-red-300'
            }`}>
              {result.type === 'success' ? <CheckCircle className="h-4 w-4 mt-0.5 shrink-0" /> : <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />}
              {result.message}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
