'use client'

import { Card, CardContent, Button } from '@/components/ui'
import { Clock, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useRouter } from 'next/navigation'

export default function PaymentHistoryPage() {
  const router = useRouter()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link href={ROUTES.PAYMENTS} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Payments
        </Link>
        <h1 className="text-2xl font-bold text-white">Payment History</h1>
        <p className="text-sm text-muted-foreground">View your recent payment activity</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="text-center py-16">
            <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-lg font-medium text-white mb-2">Payment history coming soon</h2>
            <p className="text-sm text-muted-foreground mb-6">We&apos;re working on it. Check back later.</p>
            <Button variant="outline" onClick={() => router.push(ROUTES.PAYMENTS_SEND)}>
              Send a payment
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
