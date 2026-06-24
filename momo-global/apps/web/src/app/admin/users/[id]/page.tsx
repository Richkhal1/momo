'use client'

import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '@/components/ui'
import { ArrowLeft, Shield, CreditCard, ArrowRightLeft } from 'lucide-react'
import Link from 'next/link'
import { use } from 'react'

const userData: Record<string, { name: string; email: string; phone: string; kycTier: string; status: string; joined: string; transactions: number; cards: number }> = {
  '1': { name: 'Kwame Asante', email: 'kwame@example.com', phone: '+233501234567', kycTier: 'VERIFIED', status: 'active', joined: 'Jan 2025', transactions: 142, cards: 3 },
  '2': { name: 'Ama Serwaa', email: 'ama@example.com', phone: '+233501234568', kycTier: 'BASIC', status: 'active', joined: 'Mar 2025', transactions: 89, cards: 1 },
  '3': { name: 'Yaw Mensah', email: 'yaw@example.com', phone: '+233501234569', kycTier: 'UNVERIFIED', status: 'inactive', joined: 'Feb 2025', transactions: 12, cards: 0 },
  '4': { name: 'Efia Osei', email: 'efia@example.com', phone: '+233501234570', kycTier: 'PREMIUM', status: 'active', joined: 'Nov 2024', transactions: 211, cards: 5 },
  '5': { name: 'Kofi Boateng', email: 'kofi@example.com', phone: '+233501234571', kycTier: 'VERIFIED', status: 'active', joined: 'Dec 2024', transactions: 67, cards: 2 },
}

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const user = userData[id]

  if (!user) {
    return (
      <div className="space-y-6">
        <Link href="/admin/users"><Button variant="ghost" className="gap-1"><ArrowLeft className="h-4 w-4" /> Back to Users</Button></Link>
        <Card><CardContent className="p-12 text-center"><p className="text-muted-foreground">User not found</p></CardContent></Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link href="/admin/users"><Button variant="ghost" className="gap-1"><ArrowLeft className="h-4 w-4" /> Back to Users</Button></Link>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email} · {user.phone}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={user.kycTier === 'PREMIUM' ? 'success' : user.kycTier === 'VERIFIED' ? 'info' : 'warning'}>{user.kycTier}</Badge>
          <Badge variant={user.status === 'active' ? 'success' : 'neutral'}>{user.status}</Badge>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/kyc">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <Shield className="h-8 w-8 text-gold" />
              <div>
                <p className="text-2xl font-bold text-white">{user.kycTier}</p>
                <p className="text-sm text-muted-foreground">KYC Tier</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/transactions">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <ArrowRightLeft className="h-8 w-8 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{user.transactions}</p>
                <p className="text-sm text-muted-foreground">Transactions</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/cards">
          <Card className="hover:border-gold/20 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <CreditCard className="h-8 w-8 text-emerald-400" />
              <div>
                <p className="text-2xl font-bold text-white">{user.cards}</p>
                <p className="text-sm text-muted-foreground">Cards</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
