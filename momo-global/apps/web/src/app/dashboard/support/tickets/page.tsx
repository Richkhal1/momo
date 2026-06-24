'use client'

import { useTickets } from '@/hooks'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Ticket, Plus, MessageSquare } from 'lucide-react'
import { formatDate, cn } from '@/lib/utils'
import Link from 'next/link'

const priorityColors: Record<string, string> = {
  URGENT: 'text-red-400 bg-red-500/10',
  HIGH: 'text-orange-400 bg-orange-500/10',
  MEDIUM: 'text-yellow-400 bg-yellow-500/10',
  LOW: 'text-blue-400 bg-blue-500/10',
}

const statusVariants: Record<string, 'success' | 'warning' | 'neutral' | 'error'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'neutral',
  WAITING_ON_CUSTOMER: 'warning',
  RESOLVED: 'success',
  CLOSED: 'neutral',
}

export default function TicketsPage() {
  const { data: ticketsData } = useTickets()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Support Tickets</h1>
          <p className="text-sm text-muted-foreground">View and manage your support requests</p>
        </div>
        <Link href="/dashboard/support/new">
          <Button className="gap-2"><Plus className="h-4 w-4" /> New Ticket</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Last Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ticketsData?.data?.map((ticket: any) => (
                <TableRow key={ticket.id}>
                  <TableCell>
                    <Link href={`/dashboard/support/tickets/${ticket.id}`} className="text-white font-medium hover:text-gold transition-colors">
                      {ticket.subject}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariants[ticket.status] || 'neutral'}>{ticket.status?.replace(/_/g, ' ')}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className={cn('px-2 py-0.5 rounded text-xs font-medium', priorityColors[ticket.priority] || 'text-gray-400 bg-gray-500/10')}>
                      {ticket.priority}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(ticket.createdAt)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{ticket.lastMessage?.slice(0, 30) || '—'}</TableCell>
                </TableRow>
              ))}
              {(!ticketsData?.data || ticketsData.data.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12">
                    <Ticket className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground mb-4">No tickets yet</p>
                    <Link href="/dashboard/support/new"><Button variant="outline" size="sm">Create your first ticket</Button></Link>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
