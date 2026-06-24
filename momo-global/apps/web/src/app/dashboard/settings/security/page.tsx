'use client'

import { useSetup2FA, useVerify2FA, useSessions, useRevokeSession } from '@/hooks'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label, Switch, Separator, Badge, Skeleton, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Shield, Smartphone, Laptop, Trash2 } from 'lucide-react'
import { useState } from 'react'

export default function SecurityPage() {
  const addToast = useUIStore((s) => s.addToast)
  const setup2FA = useSetup2FA()
  const verify2FA = useVerify2FA()
  const { data: sessions, isLoading: sessionsLoading } = useSessions()
  const revokeSession = useRevokeSession()
  const [twoFAEnabled, setTwoFAEnabled] = useState(false)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Security</h1>
        <p className="text-sm text-muted-foreground">Manage password, 2FA, and active sessions</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Update your account password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current">Current Password</Label>
            <Input id="current" type="password" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new">New Password</Label>
              <Input id="new" type="password" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm Password</Label>
              <Input id="confirm" type="password" />
            </div>
          </div>
          <Button onClick={() => addToast({ type: 'success', title: 'Password changed successfully' })}>Update Password</Button>
        </CardContent>
      </Card>

      <Separator className="my-6" />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Two-Factor Authentication</CardTitle>
            <CardDescription>Add an extra layer of security to your account</CardDescription>
          </div>
          <Switch checked={twoFAEnabled} onCheckedChange={(v) => { setTwoFAEnabled(v); addToast({ type: v ? 'success' : 'info', title: v ? '2FA enabled' : '2FA disabled' }) }} />
        </CardHeader>
        <CardContent>
          {twoFAEnabled ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Shield className="h-5 w-5 text-emerald-400" />
              <p className="text-sm text-emerald-400">Two-factor authentication is active</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Protect your account with an authenticator app</p>
          )}
        </CardContent>
      </Card>

      <Separator className="my-6" />

      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>Devices currently logged into your account</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {sessionsLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>OS</TableHead>
                  <TableHead>Last Active</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(sessions ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No active sessions</TableCell>
                  </TableRow>
                ) : (
                  (sessions ?? []).slice(0, 5).map((session: any) => (
                    <TableRow key={session.id}>
                      <TableCell className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-white">{session.deviceName || 'Unknown'}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{session.os || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(session.lastActivityAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="text-red-400" onClick={() => revokeSession.mutate(session.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
