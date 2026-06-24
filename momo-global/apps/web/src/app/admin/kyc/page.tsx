'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Input } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Search, CheckCircle, XCircle, Download } from 'lucide-react'
import { formatDate, cn } from '@/lib/utils'
import Link from 'next/link'

const pendingKyc = [
  { id: 'KYC001', user: 'Akua Pokuah', tier: 'VERIFIED', submitted: '2025-06-21T10:30:00Z', documents: 3, status: 'pending' },
  { id: 'KYC002', user: 'Nana Addo', tier: 'PREMIUM', submitted: '2025-06-20T14:15:00Z', documents: 4, status: 'pending' },
  { id: 'KYC003', user: 'Abena Owusu', tier: 'VERIFIED', submitted: '2025-06-19T09:00:00Z', documents: 2, status: 'review' },
  { id: 'KYC004', user: 'Kojo Asare', tier: 'BASIC', submitted: '2025-06-18T16:45:00Z', documents: 3, status: 'pending' },
  { id: 'KYC005', user: 'Esi Amankwah', tier: 'PREMIUM', submitted: '2025-06-17T11:20:00Z', documents: 5, status: 'flagged' },
]

export default function AdminKycPage() {
  const [search, setSearch] = useState('')
  const addToast = useUIStore((s) => s.addToast)

  const filtered = pendingKyc.filter((k) =>
    !search || k.user.toLowerCase().includes(search.toLowerCase()) || k.id.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">KYC Verification</h1>
        <p className="text-sm text-muted-foreground">Review and approve identity verification requests</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Pending Review', value: '342', color: 'text-yellow-400', href: '/admin/kyc' },
          { label: 'Approved (24h)', value: '28', color: 'text-emerald-400', href: '/admin/users' },
          { label: 'Rejected (24h)', value: '5', color: 'text-red-400', href: '/admin/users' },
          { label: 'Flagged', value: '12', color: 'text-orange-400', href: '/admin/fraud' },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:border-gold/20 transition-colors cursor-pointer">
              <CardContent className="p-4">
                <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
            </div>
            <Link href="/admin/users">
              <Button variant="outline" size="sm">View All Users</Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Requested Tier</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((kyc) => (
                <TableRow key={kyc.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{kyc.id}</TableCell>
                  <TableCell className="text-white font-medium">{kyc.user}</TableCell>
                  <TableCell><Badge variant={kyc.tier === 'PREMIUM' ? 'success' : 'info'}>{kyc.tier}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{kyc.documents} files</TableCell>
                  <TableCell className="text-muted-foreground text-xs">{formatDate(kyc.submitted)}</TableCell>
                  <TableCell>
                    <Badge variant={kyc.status === 'pending' ? 'warning' : kyc.status === 'review' ? 'info' : 'error'}>
                      {kyc.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'success', title: `${kyc.user} approved` })}>
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'error', title: `${kyc.user} rejected` })}>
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
    </div>
  )
}
