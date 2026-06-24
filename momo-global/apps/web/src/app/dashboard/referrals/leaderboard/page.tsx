'use client'

import { useLeaderboard, useMyRank, useLeaderboardTiers } from '@/hooks'
import { Card, CardHeader, CardTitle, CardContent, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Trophy, Medal, Award, Crown } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'

export default function LeaderboardPage() {
  const { data: leaderboard } = useLeaderboard()
  const { data: myRank } = useMyRank()
  const { data: tiers } = useLeaderboardTiers()

  const rankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="h-4 w-4 text-gold" />
    if (rank === 2) return <Medal className="h-4 w-4 text-gray-300" />
    if (rank === 3) return <Medal className="h-4 w-4 text-amber-600" />
    return <span className="text-sm text-muted-foreground">{rank}</span>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
        <p className="text-sm text-muted-foreground">Top referrers and rewards</p>
      </div>

      {myRank && (
        <Card className="border-gold/30 bg-gradient-to-r from-gold/10 to-midnight">
          <CardContent className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Trophy className="h-8 w-8 text-gold" />
              <div>
                <p className="text-sm text-muted-foreground">Your Rank</p>
                <p className="text-xl font-bold text-white">#{myRank.rank}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Participants</p>
              <p className="text-lg font-semibold text-white">{myRank.totalParticipants}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {tiers?.map((tier: any) => (
          <Card key={tier.name}>
            <CardContent className="p-6 text-center">
              <Award className={cn('h-8 w-8 mx-auto mb-2', tier.name === 'GOLD' ? 'text-gold' : tier.name === 'SILVER' ? 'text-gray-300' : 'text-amber-600')} />
              <p className="text-sm font-medium text-white">{tier.name}</p>
              <p className="text-xs text-muted-foreground">{tier.minReferrals} referrals</p>
              <p className="text-xs text-gold mt-1">{formatCurrency(tier.reward)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Referrals</TableHead>
                <TableHead>Rewards</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaderboard?.map((entry: any) => (
                <TableRow key={entry.rank}>
                  <TableCell className="w-12">{rankIcon(entry.rank)}</TableCell>
                  <TableCell className="text-white font-medium">{entry.firstName ? `${entry.firstName} ${entry.lastName}` : 'Anonymous'}</TableCell>
                  <TableCell>{entry.referralCount}</TableCell>
                  <TableCell className="text-emerald-400">{formatCurrency(entry.earnings)}</TableCell>
                </TableRow>
              ))}
              {(!leaderboard || leaderboard.length === 0) && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No entries yet</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
