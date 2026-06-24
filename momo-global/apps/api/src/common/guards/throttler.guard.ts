import { Injectable, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import { RedisService } from '../../redis/redis.service'

@Injectable()
export class ThrottlerGuard {
  constructor(
    private reflector: Reflector,
    private configService: ConfigService,
    private redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const key = this.generateKey(request)
    const limit = this.reflector.get<number>('throttle:limit', context.getHandler())
      || this.configService.get<number>('auth.throttler.global.limit', 100)
    const ttl = this.reflector.get<number>('throttle:ttl', context.getHandler())
      || this.configService.get<number>('auth.throttler.global.ttl', 60000)

    const current = await this.redis.incr(`ratelimit:${key}`)
    if (current === 1) {
      await this.redis.expire(`ratelimit:${key}`, Math.floor(ttl / 1000))
    }

    if (current > limit) {
      throw new HttpException('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS)
    }

    return true
  }

  private generateKey(request: any): string {
    const forwarded = request.headers['x-forwarded-for']
    const ip = forwarded?.split(',')[0]?.trim() || request.ip || 'unknown'
    const route = request.route?.path || request.url
    return `${ip}:${route}`
  }
}
