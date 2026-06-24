import { Injectable } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-custom'
import { Request } from 'express'
import { ConfigService } from '@nestjs/config'
import { RedisService } from '../../../redis/redis.service'

@Injectable()
export class OtpStrategy extends PassportStrategy(Strategy, 'otp') {
  constructor(
    private configService: ConfigService,
    private redis: RedisService,
  ) {
    super()
  }

  async validate(req: Request): Promise<boolean> {
    const { recipient, code, purpose } = req.body
    if (!recipient || !code || !purpose) return false

    const key = `${purpose}:${recipient}`
    const isValid = await this.redis.verifyOtp(key, code)
    return isValid
  }
}
