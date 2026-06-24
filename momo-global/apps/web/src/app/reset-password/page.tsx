'use client'

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useResetPassword } from '@/hooks'
import { resetPasswordSchema } from '@/lib/validations'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui'
import { ROUTES } from '@/lib/constants'
import { ChevronLeft } from 'lucide-react'

export default function ResetPasswordPage() {
  const resetPassword = useResetPassword()

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
  })

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-xl">M</span>
          </div>
          <CardTitle>Set new password</CardTitle>
          <CardDescription>Enter the reset code sent to your phone or email</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((data) => resetPassword.mutate(data))} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier">Phone or Email</Label>
              <Input
                id="identifier"
                type="text"
                placeholder="+233XXXXXXXXX or email@example.com"
                {...register('identifier')}
              />
              {errors.identifier && <p className="text-xs text-red-400">{errors.identifier.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="otpCode">Reset Code</Label>
              <Input
                id="otpCode"
                type="text"
                placeholder="000000"
                maxLength={8}
                {...register('otpCode')}
              />
              {errors.otpCode && <p className="text-xs text-red-400">{errors.otpCode.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Enter new password"
                {...register('newPassword')}
              />
              {errors.newPassword && <p className="text-xs text-red-400">{errors.newPassword.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={resetPassword.isPending} size="lg">
              {resetPassword.isPending ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link href={ROUTES.LOGIN} className="inline-flex items-center gap-1 text-sm text-gold hover:underline">
              <ChevronLeft className="h-4 w-4" />
              Back to sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
