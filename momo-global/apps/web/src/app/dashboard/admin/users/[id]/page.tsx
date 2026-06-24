'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Separator } from '@/components/ui'
import { ArrowLeft, Shield, Mail, Phone, Calendar, Clock, CreditCard, ArrowRightLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useParams } from 'next/navigation'

export default function AdminUserDetailPage() {
  const params = useParams()

  const user = {
    id: params.id as string,
    name: 'Kwame Asante',
    email: 'kwame@example.com',
    phone: '+233501234567',
    kycTier: 'VERIFIED',
    status: 'active',
    joined: '2024-03-15',
    lastActive: '2025-06-21',
    twoFactor: true,
    transactions: 47,
    cards: 3,
  }

  return (
    <div className="space-y-6">
      <Link href={ROUTES.ADMIN_USERS} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Users
      </Link>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-gold/20 flex items-center justify-center">
                <span className="text-xl font-bold text-gold">{user.name.split(' ').map((n) => n[0]).join('')}</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{user.name}</h1>
                <div className="flex items-center gap-3 mt-1">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground"><Mail className="h-3 w-3" />{user.email}</div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground"><Phone className="h-3 w-3" />{user.phone}</div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={user.status === 'active' ? 'success' : 'neutral'}>{user.status}</Badge>
              <Badge variant={user.kycTier === 'PREMIUM' ? 'success' : user.kycTier === 'VERIFIED' ? 'info' : 'warning'}>{user.kycTier}</Badge>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1"><Calendar className="h-3 w-3" />Joined {user.joined}</div>
            <div className="flex items-center gap-1"><Clock className="h-3 w-3" />Last active {user.lastActive}</div>
            <div className="flex items-center gap-1"><ArrowRightLeft className="h-3 w-3" />{user.transactions} transactions</div>
            <div className="flex items-center gap-1"><CreditCard className="h-3 w-3" />{user.cards} cards</div>
            {user.twoFactor && <Shield className="h-3 w-3 text-emerald-400" />}
          </div>

          <Separator className="my-4" />

          <div className="flex gap-2">
            <Button size="sm" variant="outline">Suspend User</Button>
            <Button size="sm">Activate User</Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <Card><CardContent className="p-6 text-center text-muted-foreground">User overview data coming soon</CardContent></Card>
        </TabsContent>
        <TabsContent value="transactions">
          <Card><CardContent className="p-6 text-center text-muted-foreground">Transaction history coming soon</CardContent></Card>
        </TabsContent>
        <TabsContent value="activity">
          <Card><CardContent className="p-6 text-center text-muted-foreground">Activity log coming soon</CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
