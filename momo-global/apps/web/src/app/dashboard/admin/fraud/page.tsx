'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { useUIStore } from '@/stores'
import { AlertTriangle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

const fraudFlags = [
  { id: '1', user: 'Yaw Mensah', reason: 'Multiple failed login attempts', severity: 'HIGH', date: '2025-06-21T08:30:00Z', resolved: false },
  { id: '2', user: 'Anonymous User', reason: 'Unusual transaction pattern', severity: 'CRITICAL', date: '2025-06-20T14:15:00Z', resolved: false },
  { id: '3', user: 'Test Account', reason: 'Suspicious device fingerprint', severity: 'MEDIUM', date: '2025-06-19T10:00:00Z', resolved: false },
  { id: '4', user: 'Kofi Boateng', reason: 'IP geolocation mismatch', severity: 'LOW', date: '2025-06-18T22:45:00Z', resolved: true },
]

const severityVariant: Record<string, 'error' | 'warning' | 'info' | 'neutral'> = {
  CRITICAL: 'error',
  HIGH: 'warning',
  MEDIUM: 'info',
  LOW: 'neutral',
}

export default function AdminFraudPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fraud Detection</h1>
        <p className="text-sm text-muted-foreground">Monitor and resolve fraud flags</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fraudFlags.map((flag) => (
                <TableRow key={flag.id}>
                  <TableCell className="text-white font-medium">{flag.user}</TableCell>
                  <TableCell className="text-muted-foreground">{flag.reason}</TableCell>
                  <TableCell><Badge variant={severityVariant[flag.severity]}>{flag.severity}</Badge></TableCell>
                  <TableCell className="text-muted-foreground text-xs">{formatDate(flag.date)}</TableCell>
                  <TableCell>
                    <Badge variant={flag.resolved ? 'success' : 'warning'}>{flag.resolved ? 'Resolved' : 'Open'}</Badge>
                  </TableCell>
                  <TableCell>
                    {!flag.resolved && (
                      <Button size="sm" variant="outline" onClick={() => addToast({ type: 'success', title: `Flag ${flag.id} resolved` })}>Resolve</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
