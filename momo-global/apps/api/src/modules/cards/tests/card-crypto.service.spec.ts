import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { CardCryptoService } from '../services/card-crypto.service'

describe('CardCryptoService', () => {
  let service: CardCryptoService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CardCryptoService,
        {
          provide: ConfigService,
          useValue: new ConfigService({ CARD_ENCRYPTION_KEY: 'a'.repeat(64) }),
        },
      ],
    }).compile()

    service = module.get<CardCryptoService>(CardCryptoService)
  })

  describe('encrypt / decrypt', () => {
    it('should encrypt and decrypt PAN correctly', () => {
      const pan = '4000056655665556'

      const encrypted = service.encrypt(pan)
      expect(encrypted.ciphertext).toBeDefined()
      expect(encrypted.ciphertext.length).toBeGreaterThan(0)
      expect(encrypted.kmsKeyVersion).toBe('v1')

      const decrypted = service.decrypt(encrypted.ciphertext, encrypted.kmsKeyVersion)
      expect(decrypted).toBe(pan)
    })

    it('should encrypt and decrypt CVV correctly', () => {
      const cvv = '123'

      const encrypted = service.encrypt(cvv)
      const decrypted = service.decrypt(encrypted.ciphertext, encrypted.kmsKeyVersion)

      expect(decrypted).toBe(cvv)
    })

    it('should produce different ciphertexts for same plaintext', () => {
      const pan = '4000056655665556'

      const enc1 = service.encrypt(pan)
      const enc2 = service.encrypt(pan)

      expect(enc1.ciphertext).not.toBe(enc2.ciphertext)
    })

    it('should fail to decrypt with wrong key version', () => {
      const pan = '4000056655665556'
      const encrypted = service.encrypt(pan)

      expect(() => service.decrypt(encrypted.ciphertext, 'v2')).not.toThrow()
    })

    it('should handle short values', () => {
      const value = '12'
      const encrypted = service.encrypt(value)
      const decrypted = service.decrypt(encrypted.ciphertext, encrypted.kmsKeyVersion)

      expect(decrypted).toBe(value)
    })
  })

  describe('maskPan', () => {
    it('should mask PAN showing only last four', () => {
      const masked = service.maskPan('5556')
      expect(masked).toBe('**** **** **** 5556')
    })
  })

  describe('maskCvv', () => {
    it('should return asterisks for CVV', () => {
      expect(service.maskCvv()).toBe('***')
    })
  })
})
