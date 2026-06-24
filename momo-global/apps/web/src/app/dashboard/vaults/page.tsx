'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@/components/ui'
import { useUIStore } from '@/stores'
import { PiggyBank, Plus, Target, TrendingUp, Clock } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'

const sampleVaults = [
  { name: 'Emergency Fund', target: 10000, saved: 4500, icon: PiggyBank, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { name: 'Vacation', target: 5000, saved: 1200, icon: Target, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { name: 'New Laptop', target: 3000, saved: 2800, icon: TrendingUp, color: 'text-purple-400', bg: 'bg-purple-500/10' },
]

export default function VaultsPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Vaults</h1>
          <p className="text-sm text-muted-foreground">Save towards your financial goals</p>
        </div>
        <Button className="gap-2" onClick={() => addToast({ type: 'success', title: 'Vault creation coming soon' })}>
          <Plus className="h-4 w-4" />Create Vault
        </Button>
      </div>

      {sampleVaults.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <PiggyBank className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <h3 className="text-lg font-medium text-white mb-1">No vaults yet</h3>
            <p className="text-sm text-muted-foreground mb-6">Create your first savings vault to start reaching your goals</p>
            <Button>Create Your First Vault</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sampleVaults.map((vault) => {
            const Icon = vault.icon
            const progress = Math.round((vault.saved / vault.target) * 100)
            return (
              <Card key={vault.name}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={cn('p-2 rounded-lg', vault.bg)}>
                      <Icon className={cn('h-5 w-5', vault.color)} />
                    </div>
                    <span className="text-xs text-muted-foreground">{progress}%</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{vault.name}</h3>
                  <p className="mt-1 text-2xl font-bold text-white">{formatCurrency(vault.saved)}</p>
                  <p className="text-sm text-muted-foreground">Target: {formatCurrency(vault.target)}</p>
                  <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
