'use client'

import { useCreateTicket } from '@/hooks'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { supportTicketSchema, type SupportTicketFormData } from '@/lib/validations'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label } from '@/components/ui'
import { MessageSquare, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewTicketPage() {
  const router = useRouter()
  const createTicket = useCreateTicket()

  const { register, handleSubmit, formState: { errors } } = useForm<SupportTicketFormData>({
    resolver: zodResolver(supportTicketSchema) as any,
  })

  const onSubmit = (data: SupportTicketFormData) => {
    createTicket.mutate(data, {
      onSuccess: (ticket: any) => router.push(`/dashboard/support/tickets/${ticket.id}`),
    })
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <Link href="/dashboard/support/tickets" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Tickets
        </Link>
        <h1 className="text-2xl font-bold text-white">New Ticket</h1>
        <p className="text-sm text-muted-foreground">Submit a support request</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" placeholder="Brief description of your issue" {...register('subject')} />
              {errors.subject && <p className="text-xs text-red-400">{errors.subject.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <textarea
                id="message"
                rows={5}
                className="flex w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white placeholder:text-muted-foreground focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20 resize-none"
                placeholder="Describe your issue in detail..."
                {...register('message')}
              />
              {errors.message && <p className="text-xs text-red-400">{errors.message.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                {...register('priority')}
              >
                <option value="">Select priority</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <Button type="submit" className="w-full" disabled={createTicket.isPending}>
              <MessageSquare className="h-4 w-4 mr-2" />
              {createTicket.isPending ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
