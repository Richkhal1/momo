import { TokenPair } from './token-pair.interface'

export interface AuthResult {
  user: {
    id: string
    email: string | null
    phone: string
    firstName: string
    lastName: string
    kycTier: string
    isTwoFactorEnabled: boolean
    isAdmin: boolean
  }
  tokens: TokenPair
}
