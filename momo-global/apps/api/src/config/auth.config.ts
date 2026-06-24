import { registerAs } from '@nestjs/config'

export default registerAs('auth', () => ({
  jwt: {
    secret: process.env.JWT_SECRET || 'super-secret-change-in-production',
    issuer: process.env.JWT_ISSUER || 'momo-global',
    audience: process.env.JWT_AUDIENCE || 'momo-global-api',
    accessTokenTtl: parseInt(process.env.JWT_ACCESS_TTL || '900', 10),
    refreshTokenTtl: parseInt(process.env.JWT_REFRESH_TTL || '604800', 10),
  },
  otp: {
    length: parseInt(process.env.OTP_LENGTH || '6', 10),
    ttl: parseInt(process.env.OTP_TTL || '300', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10),
  },
  password: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  },
  throttler: {
    global: { ttl: 60000, limit: 100 },
    auth: { ttl: 60000, limit: 10 },
    otp: { ttl: 60000, limit: 3 },
  },
  twoFactor: {
    appName: process.env.TFA_APP_NAME || 'MoMoGlobal',
  },
}))
