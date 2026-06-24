import { Injectable, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../../prisma/prisma.service'
import { LeaderboardQueryDto } from '../dto'
import { LeaderboardEntry } from '../interfaces'

@Injectable()
export class ReferralLeaderboardService {
  private readonly logger = new Logger(ReferralLeaderboardService.name)

  constructor(private readonly prisma: PrismaService) {}

  async getLeaderboard(query: LeaderboardQueryDto): Promise<{ data: LeaderboardEntry[]; meta: { total: number } }> {
    const limit = query.limit || 20
    const offset = query.offset || 0

    let dateFilter = ''
    switch (query.period) {
      case 'this-week':
        dateFilter = `AND rr.created_at >= DATE_TRUNC('week', CURRENT_DATE)`
        break
      case 'this-month':
        dateFilter = `AND rr.created_at >= DATE_TRUNC('month', CURRENT_DATE)`
        break
      case 'this-year':
        dateFilter = `AND rr.created_at >= DATE_TRUNC('year', CURRENT_DATE)`
        break
      default:
        dateFilter = ''
    }

    const tierJoin = query.tier
      ? `INNER JOIN referral_tiers rt ON rt.name = '${query.tier.replace(/'/g, "''")}'`
      : ''

    const rankSql = `
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        COALESCE(sub.cnt, 0) as total_referrals,
        COALESCE(sub.converted, 0) as converted_referrals,
        COALESCE(sub.total, 0) as total_earnings,
        COALESCE(rt.name, 'BRONZE') as tier_name,
        COALESCE(rt.color, '#B8860B') as color
      FROM (
        SELECT
          rr.user_id,
          COUNT(DISTINCT r.id) as cnt,
          COUNT(DISTINCT CASE WHEN r.status IN ('ACTIVE', 'CONVERTED') THEN r.id END) as converted,
          SUM(rr.amount) as total
        FROM referral_rewards rr
        LEFT JOIN referrals r ON r.id = rr.referral_id
        WHERE rr.type = 'COMMISSION'
        ${dateFilter}
        GROUP BY rr.user_id
      ) sub
      INNER JOIN users u ON u.id = sub.user_id
      LEFT JOIN referral_tiers rt ON (
        (SELECT COUNT(*) FROM referrals r2 WHERE r2.referrer_id = sub.user_id AND r2.status IN ('ACTIVE', 'CONVERTED')) >= rt.min_referrals
        AND COALESCE(sub.total, 0) >= rt.min_volume
      )
      ${tierJoin}
      WHERE u.is_active = true AND u.deleted_at IS NULL
      ORDER BY sub.total DESC
      LIMIT $1::int OFFSET $2::int
    `

    const countSql = `
      SELECT COUNT(*) as total FROM (
        SELECT rr.user_id
        FROM referral_rewards rr
        WHERE rr.type = 'COMMISSION'
        ${dateFilter}
        GROUP BY rr.user_id
      ) sub
      INNER JOIN users u ON u.id = sub.user_id
      WHERE u.is_active = true AND u.deleted_at IS NULL
    `

    const [rows, countResult] = await Promise.all([
      this.prisma.$queryRawUnsafe<any[]>(rankSql, limit, offset),
      this.prisma.$queryRawUnsafe<any[]>(countSql),
    ])

    const total = countResult.length > 0 ? Number(countResult[0].total) : 0

    const data: LeaderboardEntry[] = rows.map((row: any, index: number) => ({
      rank: offset + index + 1,
      userId: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      totalReferrals: Number(row.total_referrals),
      convertedReferrals: Number(row.converted_referrals),
      totalEarnings: Number(row.total_earnings),
      tierName: row.tier_name || 'BRONZE',
      color: row.color || '#B8860B',
    }))

    return { data, meta: { total } }
  }

  async getMyRank(userId: string): Promise<{ rank: number | null; entry: LeaderboardEntry | null }> {
    const rankResult = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT rank FROM (
        SELECT rr.user_id, SUM(rr.amount) as total,
               RANK() OVER (ORDER BY SUM(rr.amount) DESC) as rank
        FROM referral_rewards rr
        WHERE rr.type = 'COMMISSION'
        GROUP BY rr.user_id
      ) sub WHERE sub.user_id = $1::uuid`,
      userId,
    )

    if (rankResult.length === 0) {
      return { rank: null, entry: null }
    }

    const rank = Number(rankResult[0].rank)

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        u.id, u.first_name, u.last_name,
        COALESCE(sub.cnt, 0) as total_referrals,
        COALESCE(sub.converted, 0) as converted_referrals,
        COALESCE(sub.total, 0) as total_earnings,
        COALESCE(rt.name, 'BRONZE') as tier_name,
        COALESCE(rt.color, '#B8860B') as color
      FROM (
        SELECT rr.user_id, COUNT(DISTINCT r.id) as cnt,
               COUNT(DISTINCT CASE WHEN r.status IN ('ACTIVE', 'CONVERTED') THEN r.id END) as converted,
               SUM(rr.amount) as total
        FROM referral_rewards rr
        LEFT JOIN referrals r ON r.id = rr.referral_id
        WHERE rr.type = 'COMMISSION' AND rr.user_id = $1::uuid
        GROUP BY rr.user_id
      ) sub
      INNER JOIN users u ON u.id = sub.user_id
      LEFT JOIN referral_tiers rt ON (
        (SELECT COUNT(*) FROM referrals r2 WHERE r2.referrer_id = sub.user_id AND r2.status IN ('ACTIVE', 'CONVERTED')) >= rt.min_referrals
        AND COALESCE(sub.total, 0) >= rt.min_volume
      )
      WHERE u.is_active = true AND u.deleted_at IS NULL`,
      userId,
    )

    if (rows.length === 0) return { rank: null, entry: null }

    const row = rows[0]
    const entry: LeaderboardEntry = {
      rank,
      userId: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      totalReferrals: Number(row.total_referrals),
      convertedReferrals: Number(row.converted_referrals),
      totalEarnings: Number(row.total_earnings),
      tierName: row.tier_name || 'BRONZE',
      color: row.color || '#B8860B',
    }

    return { rank, entry }
  }

  async getTopReferrers(limit = 10): Promise<LeaderboardEntry[]> {
    const result = await this.getLeaderboard({ limit, offset: 0, period: 'all-time' })
    return result.data
  }

  async getTiers() {
    return this.prisma.referralTier.findMany({
      orderBy: { level: 'asc' },
    })
  }

  async createTier(data: {
    name: string
    level: number
    minReferrals?: number
    minVolume?: number
    multiplier?: number
    color?: string
    description?: string
  }) {
    return this.prisma.referralTier.create({
      data: {
        name: data.name,
        level: data.level,
        minReferrals: data.minReferrals || 0,
        minVolume: new Prisma.Decimal(data.minVolume || 0),
        multiplier: new Prisma.Decimal(data.multiplier || 1),
        color: data.color || null,
        description: data.description || null,
      },
    })
  }

  async updateTier(id: string, data: Partial<{
    name: string
    level: number
    minReferrals: number
    minVolume: number
    multiplier: number
    color: string
    description: string
  }>) {
    const updateData: any = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.level !== undefined) updateData.level = data.level
    if (data.minReferrals !== undefined) updateData.minReferrals = data.minReferrals
    if (data.minVolume !== undefined) updateData.minVolume = new Prisma.Decimal(data.minVolume)
    if (data.multiplier !== undefined) updateData.multiplier = new Prisma.Decimal(data.multiplier)
    if (data.color !== undefined) updateData.color = data.color
    if (data.description !== undefined) updateData.description = data.description

    return this.prisma.referralTier.update({ where: { id }, data: updateData })
  }

  async deleteTier(id: string) {
    return this.prisma.referralTier.delete({ where: { id } })
  }
}
