'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Input } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Save, Percent, Edit3, ArrowRightLeft, CreditCard, Building, Smartphone, Wifi, Bitcoin, Globe, Coins, DollarSign } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

const feeSchedules = [
  { icon: ArrowRightLeft, name: 'Send Money (Same Network)', fee: '0.5%', min: 'GHS 0.10', max: 'GHS 5.00', color: 'text-gold' },
  { icon: ArrowRightLeft, name: 'Send Money (Cross Network)', fee: '1.0%', min: 'GHS 0.20', max: 'GHS 10.00', color: 'text-gold' },
  { icon: Smartphone, name: 'Mobile Money Deposit', fee: '0.0%', min: 'GHS 0.00', max: 'GHS 0.00', color: 'text-emerald-400' },
  { icon: Smartphone, name: 'Mobile Money Withdrawal', fee: '1.5%', min: 'GHS 0.50', max: 'GHS 15.00', color: 'text-red-400' },
  { icon: CreditCard, name: 'Card Funding', fee: '2.5%', min: 'GHS 1.00', max: 'GHS 50.00', color: 'text-blue-400' },
  { icon: CreditCard, name: 'Card Withdrawal', fee: '3.0%', min: 'GHS 2.00', max: 'GHS 100.00', color: 'text-blue-400' },
  { icon: Building, name: 'Bank Transfer (Incoming)', fee: '0.0%', min: 'GHS 0.00', max: 'GHS 0.00', color: 'text-emerald-400' },
  { icon: Building, name: 'Bank Transfer (Outgoing)', fee: '1.0%', min: 'GHS 2.00', max: 'GHS 30.00', color: 'text-emerald-400' },
  { icon: Bitcoin, name: 'Crypto Purchase', fee: '1.5%', min: 'GHS 5.00', max: 'GHS 200.00', color: 'text-orange-400' },
  { icon: Globe, name: 'International Transfer', fee: '3.5%', min: 'GHS 10.00', max: 'GHS 250.00', color: 'text-purple-400' },
]

export default function AdminFeesPage() {
  const [editing, setEditing] = useState<string | null>(null)
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Fee Schedules</h1>
          <p className="text-sm text-muted-foreground">Configure transaction fees across all payment types</p>
        </div>
        <Button size="sm" className="gap-1" onClick={() => addToast({ type: 'success', title: 'Fee schedules saved' })}>
          <Save className="h-3 w-3" /> Save All
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {feeSchedules.map((fee) => {
          const Icon = fee.icon
          const isEditing = editing === fee.name
          return (
            <Card key={fee.name}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Icon className={cn('h-6 w-6', fee.color)} />
                    <div>
                      <h3 className="font-medium text-white text-sm">{fee.name}</h3>
                      {isEditing ? (
                        <div className="flex items-center gap-1 mt-1">
                          <Input defaultValue={fee.fee.replace('%', '')} className="h-7 w-16 text-xs" />%
                        </div>
                      ) : (
                        <p className="text-lg font-bold text-gold">{fee.fee}</p>
                      )}
                    </div>
                  </div>
                  <button onClick={() => setEditing(isEditing ? null : fee.name)}>
                    <Edit3 className="h-3 w-3 text-muted-foreground hover:text-white transition-colors" />
                  </button>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Min: <span className="text-white">{fee.min}</span></span>
                  <span>Max: <span className="text-white">{fee.max}</span></span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Percent className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">All fees are calculated as a percentage of the transaction amount</span>
          </div>
          <Link href="/admin/settings">
            <Button variant="outline" size="sm">Fee Settings</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
