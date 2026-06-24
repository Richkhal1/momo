'use client'

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForgotPassword } from '@/hooks'
import { forgotPasswordSchema, type LoginFormData } from '@/lib/validations'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui'
import { ROUTES } from '@/lib/constants'
import { ChevronLeft } from 'lucide-react'

export default function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword()

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
  })

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-xl">M</span>
          </div>
          <CardTitle>Reset your password</CardTitle>
          <CardDescription>
            Enter your phone number or email and we&apos;ll send you a reset code
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((data) => forgotPassword.mutate(data.identifier))} className="space-y-4">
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

            <Button type="submit" className="w-full" disabled={forgotPassword.isPending} size="lg">
              {forgotPassword.isPending ? 'Sending...' : 'Send Reset Code'}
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
