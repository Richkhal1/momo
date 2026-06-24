import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { NotificationTemplateInput } from './interfaces/notification.interface'
import { NotificationTemplate, NotificationChannel } from '@prisma/client'
import * as Handlebars from 'handlebars'

@Injectable()
export class NotificationTemplateService {
  private readonly logger = new Logger(NotificationTemplateService.name)
  private templateCache = new Map<string, Handlebars.TemplateDelegate>()

  constructor(private prisma: PrismaService) {}

  async create(input: NotificationTemplateInput): Promise<NotificationTemplate> {
    const template = await this.prisma.notificationTemplate.create({
      data: {
        name: input.name,
        channel: input.channel,
        subject: input.subject,
        body: input.body,
        variables: input.variables,
        metadata: (input.metadata || undefined) as any,
        tenantId: input.tenantId,
      },
    })
    this.clearCache(template.name, template.channel)
    return template
  }

  async update(id: string, input: Partial<NotificationTemplateInput>): Promise<NotificationTemplate> {
    const existing = await this.prisma.notificationTemplate.findUniqueOrThrow({ where: { id } })
    const template = await this.prisma.notificationTemplate.update({
      where: { id },
      data: {
        name: input.name,
        channel: input.channel,
        subject: input.subject,
        body: input.body,
        variables: input.variables,
        metadata: (input.metadata || undefined) as any,
        tenantId: input.tenantId,
      },
    })
    this.clearCache(template.name, template.channel)
    return template
  }

  async findById(id: string): Promise<NotificationTemplate | null> {
    return this.prisma.notificationTemplate.findUnique({ where: { id, isActive: true } })
  }

  async findByName(name: string, channel: NotificationChannel): Promise<NotificationTemplate | null> {
    return this.prisma.notificationTemplate.findUnique({
      where: { name_channel: { name, channel }, isActive: true },
    })
  }

  async findAll(channel?: NotificationChannel): Promise<NotificationTemplate[]> {
    const where: any = { isActive: true }
    if (channel) where.channel = channel
    return this.prisma.notificationTemplate.findMany({ where, orderBy: { createdAt: 'desc' } })
  }

  async delete(id: string): Promise<void> {
    const t = await this.prisma.notificationTemplate.findUniqueOrThrow({ where: { id } })
    await this.prisma.notificationTemplate.update({ where: { id }, data: { isActive: false } })
    this.clearCache(t.name, t.channel)
  }

  render(template: NotificationTemplate, variables: Record<string, unknown>): { subject?: string; body: string } {
    const cacheKey = `${template.channel}:${template.name}`
    if (!this.templateCache.has(cacheKey)) {
      this.templateCache.set(cacheKey, Handlebars.compile(template.body))
    }
    const compiled = this.templateCache.get(cacheKey)!
    const body = compiled(variables)
    let subject: string | undefined
    if (template.subject) {
      const cacheKeySub = `${cacheKey}:subject`
      if (!this.templateCache.has(cacheKeySub)) {
        this.templateCache.set(cacheKeySub, Handlebars.compile(template.subject))
      }
      subject = this.templateCache.get(cacheKeySub)!(variables)
    }
    return { subject, body }
  }

  private clearCache(name: string, channel: NotificationChannel): void {
    const key = `${channel}:${name}`
    this.templateCache.delete(key)
    this.templateCache.delete(`${key}:subject`)
  }
}
