'use client'

import { Suspense, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui'
import { useAuthStore, useUIStore } from '@/stores'
import { ROUTES, API_BASE_URL } from '@/lib/constants'

function VerifyOtpForm() {
  const searchParams = useSearchParams()
  const recipient = searchParams.get('recipient') || ''
  const purpose = searchParams.get('purpose') || 'PHONE_VERIFICATION'
  const router = useRouter()
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const addToast = useUIStore((s) => s.addToast)

  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  const handleVerify = useCallback(async () => {
    if (code.length !== 6) return
    setVerifying(true)
    setError('')

    try {
      const loginRes = await fetch(`${API_BASE_URL}/auth/otp/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: recipient, code, purpose }),
      })
      const loginData = await loginRes.json()
      if (!loginRes.ok) {
        throw new Error(loginData.message || 'Login failed')
      }

      setTokens(loginData.tokens)
      setUser(loginData.user)
      addToast({ type: 'success', title: 'Phone verified! Welcome aboard.', duration: 3000 })
      router.push(ROUTES.DASHBOARD)
    } catch (err: any) {
      setError(err.message || 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }, [code, recipient, purpose, setTokens, setUser, addToast, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-xl">M</span>
          </div>
          <CardTitle>Verify Your Phone</CardTitle>
          <CardDescription>Enter the 6-digit code sent to {recipient}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">6-Digit Code</Label>
            <Input
              id="code"
              type="text"
              inputMode="numeric"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button
            type="button"
            className="w-full"
            onClick={handleVerify}
            disabled={verifying || code.length !== 6}
            size="lg"
          >
            {verifying ? 'Verifying...' : 'Verify & Continue'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Didn&apos;t receive the code?{' '}
            <button
              type="button"
              className="text-gold hover:underline"
              onClick={() => {
                fetch(`${API_BASE_URL}/auth/otp/send`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ recipient, purpose }),
                })
                addToast({ type: 'info', title: 'New code sent!', duration: 3000 })
              }}
            >
              Resend
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <VerifyOtpForm />
    </Suspense>
  )
}
