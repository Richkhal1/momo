'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge } from '@/components/ui'
import { useAuthStore } from '@/stores'
import { Shield, ArrowUpRight } from 'lucide-react'

const tiers = [
  { tier: 'UNVERIFIED', limit: 0, variant: 'neutral' as const },
  { tier: 'BASIC', limit: 50000, variant: 'warning' as const },
  { tier: 'VERIFIED', limit: 500000, variant: 'info' as const },
  { tier: 'PREMIUM', limit: 5000000, variant: 'success' as const },
]

export default function CompliancePage() {
  const user = useAuthStore((s) => s.user)
  const currentTier = user?.kycTier ?? 'UNVERIFIED'
  const currentIndex = tiers.findIndex((t) => t.tier === currentTier)
  const nextTier = tiers[currentIndex + 1]
  const current = tiers[currentIndex]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Compliance</h1>
        <p className="text-sm text-muted-foreground">KYC verification and account limits</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>KYC Verification</CardTitle>
              <CardDescription>Current tier: <Badge variant={current?.variant}>{currentTier}</Badge></CardDescription>
            </div>
            <Shield className="h-8 w-8 text-gold" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-midnight-light">
            <span className="text-sm text-muted-foreground">Daily Transaction Limit</span>
            <span className="text-sm text-white font-semibold">GHS {current?.limit.toLocaleString() ?? 0}</span>
          </div>
          {nextTier && (
            <div className="p-3 rounded-lg bg-gold/5 border border-gold/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white font-medium">Next Tier: {nextTier.tier}</p>
                  <p className="text-xs text-muted-foreground">Limit: GHS {nextTier.limit.toLocaleString()}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-gold" />
              </div>
            </div>
          )}
          <Button className="w-full">Upgrade KYC</Button>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {tiers.map((t, i) => (
          <div key={t.tier} className={`flex items-center justify-between p-3 rounded-lg ${i <= currentIndex ? 'bg-gold/5 border border-gold/10' : 'bg-white/5'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${i <= currentIndex ? 'bg-gold' : 'bg-white/20'}`} />
              <span className={`text-sm ${i <= currentIndex ? 'text-white' : 'text-muted-foreground'}`}>{t.tier}</span>
            </div>
            <span className="text-xs text-muted-foreground">GHS {t.limit.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
