import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name)
  public readonly client: Redis

  constructor(private configService: ConfigService) {
    this.client = new Redis({
      host: this.configService.get<string>('redis.host', 'localhost'),
      port: this.configService.get<number>('redis.port', 6379),
      password: this.configService.get<string>('redis.password'),
      keyPrefix: 'mg:',
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000)
        return delay
      },
    })

    this.client.on('connect', () => this.logger.log('Connected to Redis'))
    this.client.on('error', (err) => this.logger.error('Redis error', err))
  }

  async set(key: string, value: string, ttl?: number): Promise<'OK'> {
    if (ttl) {
      return this.client.setex(key, ttl, value)
    }
    return this.client.set(key, value)
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key)
  }

  async del(key: string): Promise<number> {
    return this.client.del(key)
  }

  async exists(key: string): Promise<number> {
    return this.client.exists(key)
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key)
  }

  async expire(key: string, ttl: number): Promise<number> {
    return this.client.expire(key, ttl)
  }

  async ttl(key: string): Promise<number> {
    return this.client.ttl(key)
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    return this.client.sadd(key, ...members)
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    return this.client.srem(key, ...members)
  }

  async smembers(key: string): Promise<string[]> {
    return this.client.smembers(key)
  }

  async sismember(key: string, member: string): Promise<number> {
    return this.client.sismember(key, member)
  }

  async blacklistToken(jti: string, expiresIn: number): Promise<void> {
    await this.set(`bl:${jti}`, '1', expiresIn)
  }

  async isTokenBlacklisted(jti: string): Promise<boolean> {
    const result = await this.exists(`bl:${jti}`)
    return result === 1
  }

  async storeOtp(key: string, code: string, ttl: number): Promise<void> {
    const hashed = await this.hashOtp(code)
    await this.set(`otp:${key}`, hashed, ttl)
    await this.set(`otp:attempts:${key}`, '0', ttl)
  }

  async verifyOtp(key: string, code: string): Promise<boolean> {
    const stored = await this.get(`otp:${key}`)
    if (!stored) return false
    return this.compareOtp(code, stored)
  }

  async getOtpAttempts(key: string): Promise<number> {
    const val = await this.get(`otp:attempts:${key}`)
    return val ? parseInt(val, 10) : 0
  }

  async incrementOtpAttempts(key: string): Promise<number> {
    return this.incr(`otp:attempts:${key}`)
  }

  async deleteOtp(key: string): Promise<void> {
    await this.del(`otp:${key}`)
    await this.del(`otp:attempts:${key}`)
  }

  private async hashOtp(code: string): Promise<string> {
    const crypto = await import('node:crypto')
    return crypto.createHash('sha256').update(code).digest('hex')
  }

  private async compareOtp(code: string, hash: string): Promise<boolean> {
    const crypto = await import('node:crypto')
    const computed = crypto.createHash('sha256').update(code).digest('hex')
    return computed === hash
  }
}
