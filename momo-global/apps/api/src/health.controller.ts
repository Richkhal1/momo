import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common'
import { PrismaService } from './prisma/prisma.service'
import { RedisService } from './redis/redis.service'

@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  async check() {
    const checks: Record<string, string> = {}

    try {
      await this.prisma.$queryRaw`SELECT 1`
      checks.database = 'ok'
    } catch {
      checks.database = 'error'
    }

    try {
      const redis = this.redis.client
      await redis.ping()
      checks.redis = 'ok'
    } catch {
      checks.redis = 'error'
    }

    const allOk = Object.values(checks).every((s) => s === 'ok')

    return {
      status: allOk ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks,
    }
  }
}
