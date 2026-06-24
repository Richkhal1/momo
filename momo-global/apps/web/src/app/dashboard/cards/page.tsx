'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Label, Badge } from '@/components/ui'
import { useAuthStore } from '@/stores'
import { CreditCard, Plus, Snowflake } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { API_BASE_URL } from '@/lib/constants'

export default function CardsPage() {
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const [cards, setCards] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [label, setLabel] = useState('')
  const [cardType, setCardType] = useState<'SINGLE_USE' | 'REUSABLE'>('SINGLE_USE')
  const [initialUsd, setInitialUsd] = useState('')
  const [creating, setCreating] = useState(false)
  const [freezing, setFreezing] = useState<string | null>(null)
  const [purchasing, setPurchasing] = useState<string | null>(null)
  const [purchaseAmounts, setPurchaseAmounts] = useState<Record<string, string>>({})
  const [purchaseMerchants, setPurchaseMerchants] = useState<Record<string, string>>({})

  const headers = { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }

  const fetchCards = async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}/cards`, { headers })
      const data = await res.json()
      setCards(Array.isArray(data) ? data : [])
    } catch {
      setCards([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCards() }, [user?.id])

  const handleCreate = async () => {
    if (!label || !user?.id) return
    setCreating(true)
    try {
      const res = await fetch(`${API_BASE_URL}/cards`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ cardType, name: label, initialTopup: Number(initialUsd) || 0 }),
      })
      if (res.ok) {
        setShowForm(false)
        setLabel('')
        setCardType('SINGLE_USE')
        setInitialUsd('')
        await fetchCards()
      }
    } finally {
      setCreating(false)
    }
  }

  const handleFreeze = async (id: string) => {
    setFreezing(id)
    try {
      await fetch(`${API_BASE_URL}/cards/${id}/freeze`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}` } })
      await fetchCards()
    } finally {
      setFreezing(null)
    }
  }

  const handlePurchase = async (cardId: string) => {
    const amount = purchaseAmounts[cardId]
    if (!amount || Number(amount) <= 0) return
    setPurchasing(cardId)
    try {
      const res = await fetch(`${API_BASE_URL}/cards/${cardId}/purchase`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount: Number(amount),
          merchant: purchaseMerchants[cardId] || 'Simulated Merchant',
          merchantCategory: 'Online Retail',
        }),
      })
      if (res.ok) {
        setPurchaseAmounts((p) => ({ ...p, [cardId]: '' }))
        setPurchaseMerchants((p) => ({ ...p, [cardId]: '' }))
        await fetchCards()
      }
    } finally {
      setPurchasing(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Virtual Cards</h1>
          <p className="text-sm text-muted-foreground">Create and manage virtual cards for online payments</p>
        </div>
        <Button className="gap-2" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'Create Card'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="label">Card Label</Label>
              <Input id="label" placeholder="e.g. Shopping Card" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Card Type</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm text-white">
                  <input type="radio" name="cardType" value="SINGLE_USE" checked={cardType === 'SINGLE_USE'} onChange={() => setCardType('SINGLE_USE')} />
                  Single Use
                </label>
                <label className="flex items-center gap-2 text-sm text-white">
                  <input type="radio" name="cardType" value="REUSABLE" checked={cardType === 'REUSABLE'} onChange={() => setCardType('REUSABLE')} />
                  Reloadable
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="initialUsd">Initial Amount (USD)</Label>
              <Input id="initialUsd" type="number" min="0" placeholder="0.00" value={initialUsd} onChange={(e) => setInitialUsd(e.target.value)} />
            </div>

            <Button className="w-full" onClick={handleCreate} disabled={creating || !label}>
              {creating ? 'Creating...' : 'Create Card'}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-32 animate-pulse rounded-lg bg-white/10" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : cards.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <h3 className="text-lg font-medium text-white mb-1">No cards yet</h3>
            <p className="text-sm text-muted-foreground mb-6">Create your first virtual card to start making payments</p>
            <Button onClick={() => setShowForm(true)}>Create Your First Card</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card: any) => (
            <Card key={card.id}>
              <CardContent className="p-6">
                <div className="relative h-40 rounded-lg bg-gradient-to-br from-gold/30 via-midnight-light to-midnight border border-white/10 p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <CreditCard className="h-6 w-6 text-gold" />
                    <Badge variant={card.status === 'ACTIVE' ? 'success' : 'neutral'} className={`text-[10px] ${card.status === 'FROZEN' ? 'bg-blue-900/50 text-blue-300' : ''}`}>
                      {card.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-white/60 text-xs font-mono tracking-wider">
                      {'\u2022'.repeat(4)} {'\u2022'.repeat(4)} {'\u2022'.repeat(4)} {card.lastFour || card.last4}
                    </p>
                    <p className="mt-1 text-white font-semibold">{formatCurrency(card.balance, 'USD')}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-white font-medium">{card.name || card.label || card.cardType}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2 text-xs"
                    disabled={freezing === card.id || card.status === 'FROZEN'}
                    onClick={() => handleFreeze(card.id)}
                  >
                    <Snowflake className="h-3 w-3" />
                    {freezing === card.id ? 'Freezing...' : card.status === 'FROZEN' ? 'Frozen' : 'Freeze'}
                  </Button>
                  {card.status === 'ACTIVE' && Number(card.balance) > 0 && (
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="1"
                        max={card.balance}
                        placeholder="Amt"
                        className="h-8 w-20 text-xs"
                        value={purchaseAmounts[card.id] || ''}
                        onChange={(e) => setPurchaseAmounts((p) => ({ ...p, [card.id]: e.target.value }))}
                      />
                      <Input
                        placeholder="Merchant"
                        className="h-8 flex-1 text-xs"
                        value={purchaseMerchants[card.id] || ''}
                        onChange={(e) => setPurchaseMerchants((p) => ({ ...p, [card.id]: e.target.value }))}
                      />
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        disabled={purchasing === card.id || !purchaseAmounts[card.id] || Number(purchaseAmounts[card.id]) <= 0}
                        onClick={() => handlePurchase(card.id)}
                      >
                        {purchasing === card.id ? '...' : 'Pay'}
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
