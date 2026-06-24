'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Separator } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Settings, Edit } from 'lucide-react'

const systemSettings = [
  { key: 'MAX_TRANSACTION_AMOUNT', value: 'GHS 50,000', group: 'Limits' },
  { key: 'DAILY_WITHDRAWAL_LIMIT', value: 'GHS 10,000', group: 'Limits' },
  { key: 'MIN_KYC_AGE', value: '18 years', group: 'Compliance' },
  { key: '2FA_REQUIRED', value: 'Enabled', group: 'Security' },
  { key: 'MAINTENANCE_MODE', value: 'Disabled', group: 'System' },
  { key: 'REFERRAL_BONUS', value: 'GHS 20', group: 'Rewards' },
]

export default function AdminSettingsPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">System Settings</h1>
        <p className="text-sm text-muted-foreground">Manage platform configuration</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Configuration</CardTitle></CardHeader>
        <CardContent>
          {systemSettings.map((setting, i) => (
            <div key={setting.key}>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm text-white font-medium">{setting.key}</p>
                  <p className="text-xs text-muted-foreground">{setting.group}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white">{setting.value}</span>
                  <Button variant="ghost" size="sm" onClick={() => addToast({ type: 'info', title: 'Edit feature coming soon' })}>
                    <Edit className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              {i < systemSettings.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
