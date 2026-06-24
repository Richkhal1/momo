export interface OtpPayload {
  sub: string
  purpose: string
  iat?: number
  exp?: number
}
