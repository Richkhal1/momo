import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class AdminSettingsService {
  constructor(private prisma: PrismaService) {}

  async getAll(group?: string) {
    const where: any = {}
    if (group) where.group = group
    return this.prisma.systemSetting.findMany({ where, orderBy: [{ group: 'asc' }, { key: 'asc' }] })
  }

  async getByKey(key: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } })
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`)
    return setting
  }

  async set(key: string, value: any, group?: string, description?: string, updatedBy?: string) {
    const existing = await this.prisma.systemSetting.findUnique({ where: { key } })
    if (existing) {
      return this.prisma.systemSetting.update({
        where: { key },
        data: { value: value as any, group: group || existing.group, description, updatedBy },
      })
    }
    return this.prisma.systemSetting.create({
      data: { key, value: value as any, group: group || 'general', description, updatedBy },
    })
  }

  async delete(key: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } })
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`)
    return this.prisma.systemSetting.delete({ where: { key } })
  }

  async getGrouped() {
    const settings = await this.prisma.systemSetting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] })
    const grouped: Record<string, any[]> = {}
    for (const s of settings) {
      if (!grouped[s.group]) grouped[s.group] = []
      grouped[s.group].push(s)
    }
    return grouped
  }
}
