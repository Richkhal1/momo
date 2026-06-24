'use client'

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLogin } from '@/hooks'
import { loginSchema, type LoginFormData } from '@/lib/validations'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui'
import { APP_NAME, ROUTES, API_BASE_URL } from '@/lib/constants'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore, useUIStore } from '@/stores'

export default function LoginPage() {
  const login = useLogin()
  const [show2FA, setShow2FA] = useState(false)
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const addToast = useUIStore((s) => s.addToast)
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = (data: LoginFormData) => {
    if (show2FA && !data.twoFactorCode) {
      return
    }
    login.mutate(data)
  }

  const handleSendOtp = async () => {
    if (!phone.trim()) return
    setSending(true)
    try {
      const res = await fetch(`${API_BASE_URL}/auth/otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: phone, purpose: 'LOGIN' }),
      })
      if (!res.ok) throw new Error('Failed to send OTP')
      addToast({ type: 'success', title: 'OTP sent to your phone', duration: 3000 })
      setStep('otp')
    } catch {
      addToast({ type: 'error', title: 'Failed to send OTP. Try again.', duration: 3000 })
    } finally {
      setSending(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) return
    setVerifying(true)
    try {
      const res = await fetch(`${API_BASE_URL}/auth/otp/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Login failed')
      setTokens(data.tokens)
      setUser(data.user)
      addToast({ type: 'success', title: 'Welcome!', duration: 3000 })
      router.push(ROUTES.DASHBOARD)
    } catch {
      addToast({ type: 'error', title: 'Invalid or expired code', duration: 3000 })
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-xl">M</span>
          </div>
          <CardTitle>Welcome to {APP_NAME}</CardTitle>
          <CardDescription>Sign in to manage your virtual cards and wallet</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier">Phone or Email</Label>
              <Input
                id="identifier"
                type="text"
                placeholder="+233XXXXXXXXX or email@example.com"
                {...register('identifier')}
              />
              {errors.identifier && (
                <p className="text-xs text-red-400">{errors.identifier.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            {show2FA && (
              <div className="space-y-2">
                <Label htmlFor="twoFactorCode">2FA Code</Label>
                <Input
                  id="twoFactorCode"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  {...register('twoFactorCode')}
                />
                {errors.twoFactorCode && (
                  <p className="text-xs text-red-400">{errors.twoFactorCode.message}</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end">
              <Link href={ROUTES.FORGOT_PASSWORD} className="text-xs text-gold hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="w-full" disabled={login.isPending} size="lg">
              {login.isPending ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5" /></div>
            <div className="relative flex justify-center"><span className="bg-background px-3 text-xs text-white/30">phone otp login</span></div>
          </div>

          {step === 'phone' ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp-phone">Phone Number</Label>
                <Input
                  id="otp-phone"
                  type="tel"
                  placeholder="024XXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={handleSendOtp}
                disabled={sending || !phone.trim()}
                size="lg"
              >
                {sending ? 'Sending...' : 'Send OTP'}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp-code">6-Digit OTP Code</Label>
                <Input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={handleVerifyOtp}
                disabled={verifying || otp.length !== 6}
                size="lg"
              >
                {verifying ? 'Verifying...' : 'Verify'}
              </Button>
              <button
                type="button"
                className="w-full text-xs text-gold hover:underline text-center"
                onClick={() => { setStep('phone'); setOtp('') }}
              >
                Change phone number
              </button>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href={ROUTES.REGISTER} className="text-gold hover:underline">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
