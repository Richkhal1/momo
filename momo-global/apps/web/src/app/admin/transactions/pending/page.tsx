'use client'

import { Card, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { useUIStore } from '@/stores'
import { CheckCircle, XCircle, ArrowLeft, Clock } from 'lucide-react'
import Link from 'next/link'

const pendingTx = [
  { id: 'TXN-003', user: 'Yaw Mensah', amount: 75.50, method: 'Telecel Cash', date: '2025-06-21', reason: 'Large amount for new user' },
  { id: 'TXN-006', user: 'Akua Pokuah', amount: 2200.00, method: 'Bank Transfer', date: '2025-06-20', reason: 'Bank transfer > GHS 1,000' },
  { id: 'TXN-009', user: 'Kojo Asare', amount: 500.00, method: 'MTN Momo', date: '2025-06-20', reason: 'Suspicious IP mismatch' },
  { id: 'TXN-010', user: 'Esi Amankwah', amount: 8000.00, method: 'Visa', date: '2025-06-19', reason: 'Card not present + high value' },
  { id: 'TXN-011', user: 'Kwesi Annan', amount: 320.00, method: 'AirtelTigo Money', date: '2025-06-19', reason: 'New device' },
]

export default function AdminPendingTransactionsPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <Link href="/admin/transactions"><Button variant="ghost" className="gap-1"><ArrowLeft className="h-4 w-4" /> Back to Transactions</Button></Link>

      <div>
        <h1 className="text-2xl font-bold text-white">Pending Approvals</h1>
        <p className="text-sm text-muted-foreground">Review and approve or reject flagged transactions</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Date</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingTx.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{tx.id}</TableCell>
                  <TableCell className="text-white font-medium">{tx.user}</TableCell>
                  <TableCell className="font-medium text-white">GHS {tx.amount.toFixed(2)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{tx.method}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{tx.reason}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{tx.date}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'success', title: `${tx.id} approved` })}>
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'error', title: `${tx.id} rejected` })}>
                        <XCircle className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {pendingTx.length > 0 && (
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="h-5 w-5 text-yellow-400" />
            <p className="text-sm text-muted-foreground flex-1">
              <span className="text-white font-medium">{pendingTx.length}</span> transactions awaiting review
            </p>
            <Button size="sm" onClick={() => addToast({ type: 'success', title: 'Bulk approved' })}>Approve All</Button>
            <Button size="sm" variant="outline" onClick={() => addToast({ type: 'error', title: 'Bulk rejected' })}>Reject All</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
