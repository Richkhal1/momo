import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { WebhookPayload } from '../interfaces/transaction-queue.interface'
import { TransactionStatus, TransactionType } from '@prisma/client'

@Injectable()
export class TransactionWebhookService {
  private readonly logger = new Logger(TransactionWebhookService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async dispatch(
    transactionId: string,
    userId: string,
    type: TransactionType,
    status: TransactionStatus,
    amount: number,
    currency: string,
    feeAmount: number,
    description?: string,
    providerRef?: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const endpoints = await this.prisma.webhookEndpoint.findMany({
      where: {
        userId,
        isActive: true,
        events: { has: this.eventForType(type, status) },
      },
    })

    if (endpoints.length === 0) return

    const payload: WebhookPayload = {
      event: this.eventForType(type, status),
      transactionId,
      reference: metadata?.reference as string || transactionId,
      type,
      status,
      amount,
      currency,
      feeAmount,
      description,
      providerRef,
      metadata,
      timestamp: new Date().toISOString(),
    }

    for (const endpoint of endpoints) {
      await this.prisma.webhookDelivery.create({
        data: {
          endpointId: endpoint.id,
          transactionId,
          event: payload.event,
          payload: payload as any,
          maxAttempts: endpoint.retryCount,
          nextRetryAt: new Date(),
        },
      })
    }
  }

  async retryFailed(): Promise<number> {
    const now = new Date()
    const pending = await this.prisma.webhookDelivery.findMany({
      where: {
        status: { in: ['PENDING', 'RETRYING'] },
        nextRetryAt: { lte: now },
        attemptCount: { lt: 3 },
      },
      include: { endpoint: true },
      take: 50,
    })

    for (const delivery of pending) {
      await this.sendDelivery(delivery)
    }

    return pending.length
  }

  private async sendDelivery(delivery: any): Promise<void> {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), delivery.endpoint.timeoutMs || 5000)

      const response = await fetch(delivery.endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': this.signPayload(delivery.payload, delivery.endpoint.secret),
          'X-Webhook-Event': delivery.event,
          'X-Webhook-Delivery-Id': delivery.id,
        },
        body: JSON.stringify(delivery.payload),
        signal: controller.signal,
      })

      clearTimeout(timeout)

      const body = await response.text()

      await this.prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: response.ok ? 'SUCCESS' : 'FAILED',
          httpStatus: response.status,
          responseBody: body.substring(0, 1000),
          attemptCount: { increment: 1 },
          completedAt: response.ok ? new Date() : null,
          nextRetryAt: response.ok ? null : this.calculateRetry(delivery.attemptCount + 1, delivery.maxAttempts),
        },
      })
    } catch (error: any) {
      this.logger.warn(`Webhook delivery ${delivery.id} failed: ${error.message}`)

      await this.prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: 'FAILED',
          attemptCount: { increment: 1 },
          responseBody: error.message?.substring(0, 1000),
          nextRetryAt: this.calculateRetry(delivery.attemptCount + 1, delivery.maxAttempts),
        },
      })
    }
  }

  private eventForType(type: TransactionType, status: TransactionStatus): string {
    if (status === 'SUCCESS') return `${type.toLowerCase()}.completed`
    if (status === 'FAILED') return `${type.toLowerCase()}.failed`
    if (status === 'PENDING') return `${type.toLowerCase()}.pending`
    return `${type.toLowerCase()}.${status.toLowerCase()}`
  }

  private signPayload(payload: any, secret: string): string {
    const crypto = require('crypto')
    const hmac = crypto.createHmac('sha256', secret)
    hmac.update(JSON.stringify(payload))
    return hmac.digest('hex')
  }

  private calculateRetry(attempt: number, maxAttempts: number): Date | null {
    if (attempt >= maxAttempts) return null
    const delays = [0, 60, 300, 900, 3600]
    const delay = delays[attempt] || 7200
    return new Date(Date.now() + delay * 1000)
  }
}
