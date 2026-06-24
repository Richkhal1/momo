'use client'

import { useReferralStats, useReferralTree, useReferralLinks, useReferralPayouts, useRequestPayout, useCreateReferralLink, useUpdateReferralLink } from '@/hooks'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { referralLinkSchema } from '@/lib/validations'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui'
import { Gift, Link2, Wallet, Trophy, Users, TreePine, Plus, Copy, Check } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useState } from 'react'

export default function ReferralsPage() {
  const { data: stats } = useReferralStats()
  const { data: tree } = useReferralTree()
  const { data: linksData } = useReferralLinks()
  const { data: payoutsData } = useReferralPayouts()
  const createLink = useCreateReferralLink()
  const updateLink = useUpdateReferralLink()
  const requestPayout = useRequestPayout()
  const [copied, setCopied] = useState<string | null>(null)

  const links = linksData?.data ?? []
  const payouts = payoutsData?.data ?? []
  const treeNodes = Array.isArray(tree) ? tree : []

  const { register, handleSubmit, reset } = useForm({
    resolver: zodResolver(referralLinkSchema) as any,
  })

  const onCreateLink = (data: any) => {
    createLink.mutate(data, { onSuccess: () => reset() })
  }

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(null), 2000)
  }

  const statCards = [
    { label: 'Total Referrals', value: stats?.totalReferrals ?? '...', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Earnings', value: formatCurrency(stats?.totalEarnings ?? 0), icon: Wallet, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Active Referrals', value: stats?.activeReferrals ?? 0, icon: Trophy, color: 'text-gold', bg: 'bg-gold/10' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Referrals</h1>
        <p className="text-sm text-muted-foreground">Invite friends and earn rewards</p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="links">Referral Links</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {statCards.map((s) => {
              const Icon = s.icon
              return (
                <Card key={s.label}>
                  <CardContent className="p-6">
                    <div className={cn('p-2 rounded-lg w-fit', s.bg)}>
                      <Icon className={cn('h-5 w-5', s.color)} />
                    </div>
                    <p className="mt-4 text-2xl font-bold text-white">{s.value}</p>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><TreePine className="h-5 w-5 text-gold" /> Referral Tree</CardTitle>
            </CardHeader>
            <CardContent>
              {treeNodes.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No referrals yet. Share your link to start building your tree.</p>
              ) : (
                <div className="space-y-2">
                  {treeNodes.map((node: any) => (
                    <div key={node.id} className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                      <Users className="h-4 w-4 text-gold" />
                      <span className="text-sm text-white">{node.name || node.email || node.id}</span>
                      <Badge variant="neutral" className="ml-auto">{node.level || 1}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="links" className="space-y-4">
          <div className="flex justify-end">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="gap-2"><Plus className="h-4 w-4" /> Create Link</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Referral Link</DialogTitle>
                  <DialogDescription>Create a new referral link to share with friends</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(onCreateLink)} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm text-white">Label (optional)</label>
                    <input className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20" placeholder="e.g., Friends" {...register('label')} />
                  </div>
                  <Button type="submit" className="w-full" disabled={createLink.isPending}>{createLink.isPending ? 'Creating...' : 'Create Link'}</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Label</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Clicks</TableHead>
                    <TableHead>Conversions</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {links.map((link: any) => (
                    <TableRow key={link.id}>
                      <TableCell className="text-white">{link.label || 'Unnamed'}</TableCell>
                      <TableCell>
                        <button onClick={() => copyCode(link.code)} className="flex items-center gap-1 text-sm text-gold hover:text-gold/80">
                          {link.code} {copied === link.code ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        </button>
                      </TableCell>
                      <TableCell>{link.clickCount ?? 0}</TableCell>
                      <TableCell>{link.conversionCount ?? 0}</TableCell>
                      <TableCell>
                        <button
                          onClick={() => updateLink.mutate({ id: link.id, data: { label: link.label, active: !link.isActive } })}
                          className={cn('px-2 py-0.5 rounded text-xs font-medium', link.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400')}
                        >
                          {link.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Badge variant={link.isActive ? 'success' : 'neutral'}>{link.isActive ? 'Live' : 'Off'}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {links.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No referral links yet</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payouts" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => requestPayout.mutate({})} disabled={requestPayout.isPending} className="gap-2">
              <Wallet className="h-4 w-4" /> {requestPayout.isPending ? 'Requesting...' : 'Request Payout'}
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm text-muted-foreground">{new Date(p.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-white">{formatCurrency(p.amount)}</TableCell>
                      <TableCell><Badge variant={p.status === 'PAID' ? 'success' : p.status === 'PENDING' ? 'warning' : 'neutral'}>{p.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {payouts.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No payouts yet</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard">
          <Card>
            <CardContent className="text-center py-12">
              <Trophy className="h-12 w-12 mx-auto text-gold mb-3" />
              <h3 className="text-lg font-medium text-white mb-1">Leaderboard</h3>
              <p className="text-sm text-muted-foreground mb-6">See top referrers and your ranking</p>
              <Link href={ROUTES.REFERRALS_LEADERBOARD}>
                <Button>View Leaderboard</Button>
              </Link>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
