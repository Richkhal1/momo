'use client'

import { useTicket, useReplyToTicket } from '@/hooks'
import { useParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { supportReplySchema, type SupportReplyFormData } from '@/lib/validations'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Input } from '@/components/ui'
import { ArrowLeft, MessageSquare, Send } from 'lucide-react'
import { formatDate, cn } from '@/lib/utils'

const statusColors: Record<string, string> = {
  OPEN: 'bg-yellow-500/10 text-yellow-400',
  IN_PROGRESS: 'bg-blue-500/10 text-blue-400',
  WAITING_ON_CUSTOMER: 'bg-purple-500/10 text-purple-400',
  RESOLVED: 'bg-emerald-500/10 text-emerald-400',
  CLOSED: 'bg-gray-500/10 text-gray-400',
}

export default function TicketDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const { data: ticket, isLoading } = useTicket(id)
  const replyMutation = useReplyToTicket()

  const { register, handleSubmit, reset } = useForm<SupportReplyFormData>({
    resolver: zodResolver(supportReplySchema) as any,
  })

  const onReply = (data: SupportReplyFormData) => {
    replyMutation.mutate({ ticketId: id, ...data }, { onSuccess: () => reset() })
  }

  if (isLoading) {
    return <div className="max-w-3xl mx-auto space-y-4"><div className="h-8 w-48 animate-pulse rounded bg-white/10" /><div className="h-64 animate-pulse rounded-xl bg-white/10" /></div>
  }

  if (!ticket) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
        <h2 className="text-lg font-medium text-white">Ticket not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/dashboard/support/tickets')}>Back to Tickets</Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => router.push('/dashboard/support/tickets')} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        Back to Tickets
      </button>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-xl text-white">{ticket.subject}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">Created {formatDate(ticket.createdAt, 'long')}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="neutral">{ticket.priority}</Badge>
            <span className={cn('px-2 py-1 rounded text-xs font-medium', statusColors[ticket.status] || 'bg-gray-500/10 text-gray-400')}>
              {ticket.status?.replace(/_/g, ' ')}
            </span>
          </div>
        </CardHeader>
      </Card>

      <div className="space-y-4">
        {(ticket.messages || []).map((msg: any) => (
          <div key={msg.id} className={cn('flex', msg.senderId === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[80%] rounded-xl p-4', msg.senderId === 'user' ? 'bg-gold/10 border border-gold/20' : 'bg-white/5 border border-white/10')}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-white">{msg.senderId === 'user' ? 'You' : 'Support'}</span>
                <span className="text-xs text-muted-foreground">{formatDate(msg.createdAt, 'short')}</span>
              </div>
              <p className="text-sm text-white/90">{msg.message}</p>
            </div>
          </div>
        ))}
      </div>

      {ticket.status !== 'CLOSED' && ticket.status !== 'RESOLVED' && (
        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleSubmit(onReply)} className="flex items-end gap-3">
              <div className="flex-1">
                <input
                  className="flex h-10 w-full rounded-lg border border-white/10 bg-midnight-light px-3 py-2 text-sm text-white placeholder:text-muted-foreground focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                  placeholder="Type your reply..."
                  {...register('message')}
                />
              </div>
              <Button type="submit" disabled={replyMutation.isPending} className="gap-2">
                <Send className="h-4 w-4" /> {replyMutation.isPending ? 'Sending...' : 'Send'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
