import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const TAG_LENGTH = 16
const KEY_VERSION = 'v1'

@Injectable()
export class CardCryptoService {
  private readonly logger = new Logger(CardCryptoService.name)
  private readonly masterKey: Buffer

  constructor(private configService: ConfigService) {
    const keyHex = this.configService.get<string>('CARD_ENCRYPTION_KEY')
    if (!keyHex || keyHex.length < 64) {
      if (process.env.NODE_ENV !== 'test') {
        this.logger.warn('CARD_ENCRYPTION_KEY not set or too short — using development key')
      }
    }
    this.masterKey = keyHex
      ? Buffer.from(keyHex.padEnd(64, '0').slice(0, 64), 'hex')
      : crypto.randomBytes(32)
  }

  encrypt(plaintext: string): { ciphertext: string; kmsKeyVersion: string } {
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipher = crypto.createCipheriv(ALGORITHM, this.masterKey, iv)

    let encrypted = cipher.update(plaintext, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    const tag = cipher.getAuthTag().toString('hex')

    const combined = iv.toString('hex') + tag + encrypted

    return {
      ciphertext: combined,
      kmsKeyVersion: KEY_VERSION,
    }
  }

  decrypt(ciphertext: string, kmsKeyVersion: string): string {
    const combined = Buffer.from(ciphertext, 'hex')
    const iv = combined.subarray(0, IV_LENGTH)
    const tag = combined.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH)
    const encrypted = combined.subarray(IV_LENGTH + TAG_LENGTH)

    const decipher = crypto.createDecipheriv(ALGORITHM, this.masterKey, iv)
    decipher.setAuthTag(tag)

    let decrypted = decipher.update(encrypted, undefined, 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }

  maskPan(lastFour: string): string {
    return `**** **** **** ${lastFour}`
  }

  maskCvv(): string {
    return '***'
  }
}
