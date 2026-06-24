'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Input } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Search, Snowflake, Flame, CreditCard, ExternalLink } from 'lucide-react'
import Link from 'next/link'

const cards = [
  { id: 'CRD-001', user: 'Kwame Asante', type: 'Visa', last4: '4521', status: 'active', issued: '2025-01-15', limit: 5000 },
  { id: 'CRD-002', user: 'Ama Serwaa', type: 'Mastercard', last4: '8832', status: 'active', issued: '2025-03-20', limit: 3000 },
  { id: 'CRD-003', user: 'Yaw Mensah', type: 'Visa', last4: '1176', status: 'frozen', issued: '2025-02-10', limit: 2000 },
  { id: 'CRD-004', user: 'Efia Osei', type: 'Visa', last4: '9904', status: 'active', issued: '2024-11-01', limit: 10000 },
  { id: 'CRD-005', user: 'Kofi Boateng', type: 'Mastercard', last4: '3421', status: 'cancelled', issued: '2024-12-05', limit: 4000 },
  { id: 'CRD-006', user: 'Akua Pokuah', type: 'Visa', last4: '7654', status: 'frozen', issued: '2025-04-18', limit: 3500 },
]

export default function AdminCardsPage() {
  const [search, setSearch] = useState('')
  const addToast = useUIStore((s) => s.addToast)

  const filtered = cards.filter((c) =>
    !search || c.user.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase()) || c.last4.includes(search)
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Card Management</h1>
        <p className="text-sm text-muted-foreground">View and manage all virtual and physical cards</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Link href="/admin/cards">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-white">1,247</p>
            <p className="text-sm text-muted-foreground">Total Cards</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/cards">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-emerald-400">982</p>
            <p className="text-sm text-muted-foreground">Active</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/cards">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-yellow-400">38</p>
            <p className="text-sm text-muted-foreground">Frozen</p>
          </CardContent></Card>
        </Link>
        <Link href="/admin/transactions">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer"><CardContent className="p-4">
            <p className="text-2xl font-bold text-blue-400">GHS 2.4M</p>
            <p className="text-sm text-muted-foreground">Card Volume</p>
          </CardContent></Card>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by user, card ID, or last 4..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Card ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Last 4</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Limit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((card) => (
                <TableRow key={card.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">{card.id}</TableCell>
                  <TableCell className="text-white font-medium">{card.user}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{card.type}</TableCell>
                  <TableCell className="font-mono text-sm">**** {card.last4}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{card.issued}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">GHS {card.limit.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant={card.status === 'active' ? 'success' : card.status === 'frozen' ? 'warning' : 'neutral'}>{card.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {card.status === 'active' ? (
                        <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'warning', title: `${card.id} frozen` })}>
                          <Snowflake className="h-4 w-4 text-blue-400" />
                        </Button>
                      ) : card.status === 'frozen' ? (
                        <Button size="sm" variant="ghost" onClick={() => addToast({ type: 'success', title: `${card.id} unfrozen` })}>
                          <Flame className="h-4 w-4 text-emerald-400" />
                        </Button>
                      ) : null}
                      <Link href="/admin/transactions">
                        <Button size="sm" variant="ghost"><ExternalLink className="h-3 w-3" /></Button>
                      </Link>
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
