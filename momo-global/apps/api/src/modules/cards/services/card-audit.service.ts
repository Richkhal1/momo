import { Injectable, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class CardAuditService {
  private readonly logger = new Logger(CardAuditService.name)

  constructor(private readonly prisma: PrismaService) {}

  async log(
    userId: string,
    action: string,
    cardId: string,
    details: {
      oldValues?: Record<string, unknown>
      newValues?: Record<string, unknown>
      ipAddress?: string
      userAgent?: string
      correlationId?: string
      metadata?: Record<string, unknown>
    },
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        action,
        entity: 'virtual_card',
        entityId: cardId,
        oldValues: (details.oldValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        newValues: (details.newValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        ipAddress: details.ipAddress || null,
        userAgent: details.userAgent || null,
        correlationId: details.correlationId || null,
        metadata: {
          ...details.metadata,
          timestamp: new Date().toISOString(),
        },
      },
    })

    this.logger.log(`Audit: ${action} on card ${cardId} by user ${userId}`)
  }

  async logPanReveal(
    userId: string,
    cardId: string,
    context: { ipAddress?: string; userAgent?: string; reason?: string },
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'PAN_REVEALED',
        entity: 'virtual_card',
        entityId: cardId,
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
        metadata: {
          reason: context.reason || 'user_request',
          timestamp: new Date().toISOString(),
          sensitive: true,
        },
      },
    })

    this.logger.warn(`PAN revealed for card ${cardId} by user ${userId}`)
  }

  async logCvvReveal(
    userId: string,
    cardId: string,
    context: { ipAddress?: string; userAgent?: string; reason?: string },
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'CVV_REVEALED',
        entity: 'virtual_card',
        entityId: cardId,
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
        metadata: {
          reason: context.reason || 'user_request',
          timestamp: new Date().toISOString(),
          sensitive: true,
        },
      },
    })

    this.logger.warn(`CVV revealed for card ${cardId} by user ${userId}`)
  }
}
