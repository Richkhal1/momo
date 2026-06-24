import { z } from 'zod'

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Phone or email is required'),
  password: z.string().min(1, 'Password is required'),
  twoFactorCode: z.string().length(6).optional(),
})

export const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().min(10, 'Valid phone number is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[a-z]/, 'Must contain a lowercase letter')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number')
    .regex(/[^a-zA-Z0-9]/, 'Must contain a symbol'),
  referralCode: z.string().max(20).optional().or(z.literal('')),
})

export const sendOtpSchema = z.object({
  recipient: z.string().min(1, 'Phone or email is required'),
  purpose: z.enum(['PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL']),
})

export const verifyOtpSchema = z.object({
  recipient: z.string().min(1, 'Phone or email is required'),
  purpose: z.enum(['PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL']),
  code: z.string().min(4).max(8),
})

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Phone or email is required'),
})

export const resetPasswordSchema = z.object({
  identifier: z.string().min(1, 'Phone or email is required'),
  otpCode: z.string().min(4).max(8),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[a-z]/, 'Must contain a lowercase letter')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number')
    .regex(/[^a-zA-Z0-9]/, 'Must contain a symbol'),
})

export const depositSchema = z.object({
  amount: z.coerce.number().min(1, 'Minimum deposit is 1 GHS'),
  provider: z.string().min(1, 'Payment provider is required'),
  momoMsisdn: z.string().optional().or(z.literal('')),
  network: z.string().optional().or(z.literal('')),
  description: z.string().max(255).optional().or(z.literal('')),
})

export const withdrawalSchema = z.object({
  amount: z.coerce.number().min(1, 'Minimum withdrawal is 1 GHS'),
  destinationType: z.enum(['MOMO', 'BANK']),
  momoMsisdn: z.string().optional().or(z.literal('')),
  network: z.string().optional().or(z.literal('')),
  description: z.string().max(255).optional().or(z.literal('')),
})

export const transferSchema = z.object({
  recipientWalletId: z.string().min(1, 'Recipient wallet is required'),
  amount: z.coerce.number().min(1, 'Minimum transfer is 1 GHS'),
  description: z.string().max(255).optional().or(z.literal('')),
})

export const createCardSchema = z.object({
  cardType: z.enum(['SINGLE_USE', 'REUSABLE', 'SUBSCRIPTION']).optional(),
  name: z.string().max(100).optional().or(z.literal('')),
  currency: z.string().length(3).optional(),
  spendingLimit: z.coerce.number().min(0).optional(),
  monthlyLimit: z.coerce.number().min(0).optional(),
  initialTopup: z.coerce.number().min(0).optional(),
})

export const fundCardSchema = z.object({
  amount: z.preprocess((v) => Number(v), z.number().min(1, 'Minimum top-up is 1')),
  description: z.string().max(255).optional().or(z.literal('')),
})

export const initiatePaymentSchema = z.object({
  provider: z.enum(['MTN_MOMO', 'TELECEL_CASH', 'AIRTELTIGO_MONEY']),
  amount: z.coerce.number().min(0.01),
  phone: z.string().min(10, 'Valid phone number required'),
  network: z.string().optional().or(z.literal('')),
  description: z.string().max(255).optional().or(z.literal('')),
})

export const referralLinkSchema = z.object({
  label: z.string().max(100).optional().or(z.literal('')),
})

export const payoutRequestSchema = z.object({
  amount: z.coerce.number().min(0).optional(),
})

export const supportTicketSchema = z.object({
  subject: z.string().min(1, 'Subject is required').max(200),
  message: z.string().min(1, 'Message is required').max(2000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
})

export const supportReplySchema = z.object({
  message: z.string().min(1, 'Message is required').max(2000),
})

export const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
})

export const apiKeySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
})

export const updateLimitSchema = z.object({
  dailyLimit: z.coerce.number().min(0),
  monthlyLimit: z.coerce.number().min(0),
})

export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
export type DepositFormData = z.infer<typeof depositSchema>
export type WithdrawalFormData = z.infer<typeof withdrawalSchema>
export type TransferFormData = z.infer<typeof transferSchema>
export type CreateCardFormData = z.infer<typeof createCardSchema>
export type FundCardFormData = z.infer<typeof fundCardSchema>
export type InitiatePaymentFormData = z.infer<typeof initiatePaymentSchema>
export type SupportTicketFormData = z.infer<typeof supportTicketSchema>
export type SupportReplyFormData = z.infer<typeof supportReplySchema>
