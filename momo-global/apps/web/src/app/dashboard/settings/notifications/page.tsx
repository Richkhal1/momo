'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Switch, Separator } from '@/components/ui'
import { Bell, Mail, MessageSquare, BellRing, ArrowRightLeft, Megaphone, Shield } from 'lucide-react'
import { useState } from 'react'

const notificationItems = [
  { id: 'email', label: 'Email notifications', desc: 'Receive updates via email', icon: Mail },
  { id: 'sms', label: 'SMS notifications', desc: 'Receive updates via SMS', icon: MessageSquare },
  { id: 'push', label: 'Push notifications', desc: 'Receive push notifications', icon: BellRing },
  { id: 'transactions', label: 'Transaction alerts', desc: 'Get notified on transactions', icon: ArrowRightLeft },
  { id: 'marketing', label: 'Marketing emails', desc: 'Receive promotional offers', icon: Megaphone },
  { id: 'security', label: 'Security alerts', desc: 'Important security notifications', icon: Shield },
]

export default function NotificationsPage() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    email: true, sms: false, push: true, transactions: true, marketing: false, security: true,
  })

  const toggle = (id: string) => setPrefs((p) => ({ ...p, [id]: !p[id] }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Notifications</h1>
        <p className="text-sm text-muted-foreground">Manage how you receive notifications</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>Choose which notifications you want to receive</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {notificationItems.map((item, i) => (
              <div key={item.id}>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/5">
                      <item.icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                  <Switch checked={prefs[item.id]} onCheckedChange={() => toggle(item.id)} />
                </div>
                {i < notificationItems.length - 1 && <Separator />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
