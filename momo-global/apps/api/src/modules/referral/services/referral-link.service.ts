import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { CreateReferralLinkDto, UpdateReferralLinkDto, ReferralLinkQueryDto } from '../dto'
import { randomBytes } from 'crypto'

@Injectable()
export class ReferralLinkService {
  private readonly logger = new Logger(ReferralLinkService.name)

  constructor(private readonly prisma: PrismaService) {}

  private generateCode(length = 8): string {
    return randomBytes(length)
      .toString('base64url')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, length)
      .toUpperCase()
  }

  async create(userId: string, dto: CreateReferralLinkDto) {
    let code: string
    let attempts = 0
    do {
      code = this.generateCode()
      attempts++
      if (attempts > 10) throw new BadRequestException('Failed to generate unique code')
    } while (await this.prisma.referralLink.findUnique({ where: { code } }))

    const link = await this.prisma.referralLink.create({
      data: { userId, code, label: dto.label || null },
    })

    this.logger.log(`Referral link created: ${code} for user ${userId}`)
    return link
  }

  async getLinks(userId: string, query: ReferralLinkQueryDto) {
    const where: any = { userId }
    if (query.isActive !== undefined) where.isActive = query.isActive

    const skip = ((query.page || 1) - 1) * (query.limit || 20)
    const take = query.limit || 20

    const [links, total] = await Promise.all([
      this.prisma.referralLink.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.referralLink.count({ where }),
    ])

    return {
      data: links,
      meta: { total, page: query.page || 1, limit: query.limit || 20, totalPages: Math.ceil(total / (query.limit || 20)) },
    }
  }

  async getLink(id: string, userId: string) {
    const link = await this.prisma.referralLink.findFirst({
      where: { id, userId },
    })
    if (!link) throw new NotFoundException('Referral link not found')
    return link
  }

  async getLinkByCode(code: string) {
    const link = await this.prisma.referralLink.findUnique({
      where: { code, isActive: true },
    })
    if (!link) throw new NotFoundException('Referral link not found or inactive')
    return link
  }

  async update(id: string, userId: string, dto: UpdateReferralLinkDto) {
    const link = await this.prisma.referralLink.findFirst({
      where: { id, userId },
    })
    if (!link) throw new NotFoundException('Referral link not found')

    const updated = await this.prisma.referralLink.update({
      where: { id },
      data: {
        ...(dto.label !== undefined && { label: dto.label }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    })

    return updated
  }

  async delete(id: string, userId: string) {
    const link = await this.prisma.referralLink.findFirst({
      where: { id, userId },
    })
    if (!link) throw new NotFoundException('Referral link not found')

    await this.prisma.referralLink.update({
      where: { id },
      data: { isActive: false },
    })

    return { deleted: true }
  }

  async trackClick(code: string, context?: { ip?: string; userAgent?: string }) {
    const link = await this.prisma.referralLink.findUnique({
      where: { code, isActive: true },
    })
    if (!link) throw new NotFoundException('Referral link not found')

    await this.prisma.referralLink.update({
      where: { id: link.id },
      data: { clicks: { increment: 1 } },
    })

    const clickIp = context?.ip
    const clickUserAgent = context?.userAgent
    const ipKey = clickIp ? `ref:click:${code}:${clickIp}` : null
    if (ipKey) {
      const existing = await this.prisma.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT COUNT(*)::bigint as count FROM referral_link_clicks WHERE link_id = $1::uuid AND ip = $2 AND created_at > NOW() - INTERVAL '24 hours'`,
        link.id,
        clickIp,
      )
      const isUnique = existing.length === 0 || Number(existing[0].count) === 0

      if (isUnique) {
        await this.prisma.$executeRawUnsafe(
          `INSERT INTO referral_link_clicks (link_id, ip, user_agent) VALUES ($1::uuid, $2, $3)`,
          link.id,
          clickIp || null,
          clickUserAgent || null,
        )
        await this.prisma.referralLink.update({
          where: { id: link.id },
          data: { uniqueClicks: { increment: 1 } },
        })
      }
    } else {
      await this.prisma.referralLink.update({
        where: { id: link.id },
        data: { uniqueClicks: { increment: 1 } },
      })
    }

    return { code, tracked: true }
  }

  async getClicks(linkId: string, userId: string) {
    const link = await this.prisma.referralLink.findFirst({
      where: { id: linkId, userId },
    })
    if (!link) throw new NotFoundException('Referral link not found')

    const clicks = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT id, ip, user_agent as "userAgent", created_at as "createdAt" FROM referral_link_clicks WHERE link_id = $1::uuid ORDER BY created_at DESC LIMIT 100`,
      linkId,
    )

    return { linkId, code: link.code, totalClicks: link.clicks, uniqueClicks: link.uniqueClicks, recentClicks: clicks }
  }
}
