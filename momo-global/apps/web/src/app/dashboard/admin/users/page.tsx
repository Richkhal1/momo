'use client'

import { useState } from 'react'
import { Card, CardContent, Button, Input, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Search, MoreHorizontal } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'

const sampleUsers = [
  { id: '1', name: 'Kwame Asante', email: 'kwame@example.com', phone: '+233501234567', kycTier: 'VERIFIED', status: 'active' },
  { id: '2', name: 'Ama Serwaa', email: 'ama@example.com', phone: '+233501234568', kycTier: 'BASIC', status: 'active' },
  { id: '3', name: 'Yaw Mensah', email: 'yaw@example.com', phone: '+233501234569', kycTier: 'UNVERIFIED', status: 'inactive' },
  { id: '4', name: 'Efia Osei', email: 'efia@example.com', phone: '+233501234570', kycTier: 'PREMIUM', status: 'active' },
  { id: '5', name: 'Kofi Boateng', email: 'kofi@example.com', phone: '+233501234571', kycTier: 'VERIFIED', status: 'active' },
]

export default function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  const filtered = sampleUsers.filter((u) => {
    const matchesSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = !filter || u.kycTier === filter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Users</h1>
        <p className="text-sm text-muted-foreground">Manage platform users</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-sm" />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-lg border border-white/10 bg-midnight-light px-3 text-sm text-white">
              <option value="">All Tiers</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="BASIC">Basic</option>
              <option value="VERIFIED">Verified</option>
              <option value="PREMIUM">Premium</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>KYC Tier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="text-white font-medium">{user.name}</TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell className="text-muted-foreground">{user.phone}</TableCell>
                  <TableCell>
                    <Badge variant={user.kycTier === 'PREMIUM' ? 'success' : user.kycTier === 'VERIFIED' ? 'info' : user.kycTier === 'BASIC' ? 'warning' : 'neutral'}>{user.kycTier}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.status === 'active' ? 'success' : 'neutral'}>{user.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Link href={ROUTES.ADMIN_USER(user.id)}>
                      <Button variant="ghost" size="sm"><MoreHorizontal className="h-4 w-4" /></Button>
                    </Link>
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
