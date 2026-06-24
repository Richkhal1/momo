'use client'

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRegister } from '@/hooks'
import { registerSchema, type RegisterFormData } from '@/lib/validations'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui'
import { APP_NAME, ROUTES } from '@/lib/constants'

export default function RegisterPage() {
  const register = useRegister()

  const { register: reg, handleSubmit, formState: { errors }, watch } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const password = watch('password')

  const passwordChecks = [
    { label: 'At least 8 characters', met: (password?.length ?? 0) >= 8 },
    { label: 'Contains a lowercase letter', met: /[a-z]/.test(password || '') },
    { label: 'Contains an uppercase letter', met: /[A-Z]/.test(password || '') },
    { label: 'Contains a number', met: /[0-9]/.test(password || '') },
    { label: 'Contains a symbol', met: /[^a-zA-Z0-9]/.test(password || '') },
  ]

  const onSubmit = (data: RegisterFormData) => {
    register.mutate(data)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-xl">M</span>
          </div>
          <CardTitle>Create your account</CardTitle>
          <CardDescription>Join {APP_NAME} to manage virtual cards and payments</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" placeholder="John" {...reg('firstName')} />
                {errors.firstName && <p className="text-xs text-red-400">{errors.firstName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" placeholder="Doe" {...reg('lastName')} />
                {errors.lastName && <p className="text-xs text-red-400">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" type="tel" placeholder="+233XXXXXXXXX" {...reg('phone')} />
              {errors.phone && <p className="text-xs text-red-400">{errors.phone.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email (optional)</Label>
              <Input id="email" type="email" placeholder="john@example.com" {...reg('email')} />
              {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="Create a strong password" {...reg('password')} />
              {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
              {password && (
                <ul className="space-y-1 mt-2">
                  {passwordChecks.map((check) => (
                    <li key={check.label} className={`text-xs flex items-center gap-1.5 ${check.met ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                      <span className={check.met ? 'text-emerald-400' : 'text-muted-foreground'}>{check.met ? '✓' : '○'}</span>
                      {check.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="referralCode">Referral Code (optional)</Label>
              <Input id="referralCode" placeholder="Enter referral code" {...reg('referralCode')} />
            </div>

            <Button type="submit" className="w-full" disabled={register.isPending} size="lg">
              {register.isPending ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href={ROUTES.LOGIN} className="text-gold hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
