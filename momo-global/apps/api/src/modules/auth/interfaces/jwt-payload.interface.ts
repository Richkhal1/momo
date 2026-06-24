export interface JwtPayload {
  sub: string
  email: string
  phone: string
  roles: string[]
  kycTier: string
  iat?: number
  exp?: number
}
