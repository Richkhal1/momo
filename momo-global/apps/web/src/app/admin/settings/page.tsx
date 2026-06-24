'use client'

import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Shield, Bitcoin, Coins, CreditCard, Smartphone, Lock, Globe, AlertTriangle, RefreshCw, Database, Users, Activity } from 'lucide-react'
import { useState } from 'react'

const settings = [
  { icon: Smartphone, label: 'Mobile Money', key: 'momo', desc: 'MTN, Telecel, AirtelTigo processing', enabled: true },
  { icon: CreditCard, label: 'Card Processing', key: 'cards', desc: 'Visa/Mastercard gateway', enabled: true },
  { icon: Coins, label: 'Bank Transfers', key: 'bank', desc: 'Direct bank account transfers', enabled: true },
  { icon: Bitcoin, label: 'Crypto Payments', key: 'crypto', desc: 'Cryptocurrency acceptance', enabled: false },
  { icon: Globe, label: 'International Transfers', key: 'international', desc: 'Cross-border payments', enabled: false },
  { icon: Lock, label: '2FA Enforcement', key: '2fa', desc: 'Require 2FA for all transactions', enabled: false },
  { icon: AlertTriangle, label: 'Fraud Detection', key: 'fraud', desc: 'AI-based fraud monitoring', enabled: true },
  { icon: Shield, label: 'KYC Required', key: 'kyc', desc: 'Mandatory verification for transactions', enabled: true },
  { icon: Users, label: 'New Registrations', key: 'registrations', desc: 'Allow new user signups', enabled: true },
  { icon: Activity, label: 'Transaction Limits', key: 'limits', desc: 'Daily/weekly transaction caps', enabled: true },
  { icon: RefreshCw, label: 'Auto-Settlement', key: 'settlement', desc: 'Automatic merchant settlements', enabled: false },
  { icon: Database, label: 'Data Retention', key: 'retention', desc: 'Automated data lifecycle management', enabled: true },
]

export default function AdminSettingsPage() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(Object.fromEntries(settings.map((s) => [s.key, s.enabled])))
  const addToast = useUIStore((s) => s.addToast)

  const toggle = (key: string) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }))
    addToast({ type: 'success', title: `${key} setting updated` })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">System Settings</h1>
        <p className="text-sm text-muted-foreground">Configure platform features and policies</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {settings.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.key} className="hover:border-gold/20 transition-colors">
              <CardContent className="p-4 flex items-start gap-4">
                <Icon className="h-8 w-8 text-gold mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-white text-sm">{s.label}</h3>
                    <button
                      onClick={() => toggle(s.key)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none ${toggles[s.key] ? 'bg-emerald-500' : 'bg-white/20'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${toggles[s.key] ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{s.desc}</p>
                  <Badge variant={toggles[s.key] ? 'success' : 'neutral'} className="mt-2 text-[10px]">{toggles[s.key] ? 'Enabled' : 'Disabled'}</Badge>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-white font-medium">Need to customize advanced settings?</p>
            <p className="text-xs text-muted-foreground">Environment variables, API keys, and integrations</p>
          </div>
          <Button size="sm" onClick={() => addToast({ type: 'info', title: 'Advanced settings opened' })}>Advanced Config</Button>
        </CardContent>
      </Card>
    </div>
  )
}
