import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { TicketStatus, TicketPriority } from '@prisma/client'

@Injectable()
export class AdminTicketService {
  constructor(private prisma: PrismaService) {}

  async list(query: { status?: TicketStatus; priority?: TicketPriority; assignedTo?: string; page?: number; limit?: number }) {
    const { status, priority, assignedTo, page = 1, limit = 20 } = query
    const where: any = {}
    if (status) where.status = status
    if (priority) where.priority = priority
    if (assignedTo) where.assignedTo = assignedTo
    const [data, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          _count: { select: { messages: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.supportTicket.count({ where }),
    ])
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { ticket: { select: { userId: true } } },
        },
      },
    })
    if (!ticket) throw new NotFoundException('Ticket not found')
    return ticket
  }

  async assignTicket(id: string, adminUserId: string) {
    await this.prisma.supportTicket.findUniqueOrThrow({ where: { id } })
    return this.prisma.supportTicket.update({ where: { id }, data: { assignedTo: adminUserId } })
  }

  async updateStatus(id: string, status: TicketStatus) {
    await this.prisma.supportTicket.findUniqueOrThrow({ where: { id } })
    const data: any = { status }
    if (status === TicketStatus.CLOSED || status === TicketStatus.RESOLVED) data.closedAt = new Date()
    return this.prisma.supportTicket.update({ where: { id }, data })
  }

  async reply(ticketId: string, senderId: string, message: string, attachments?: any[]) {
    await this.prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } })
    const msg = await this.prisma.supportTicketMessage.create({
      data: {
        ticketId,
        senderId,
        message,
        attachments: attachments || undefined,
      },
    })
    if (message) {
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: TicketStatus.IN_PROGRESS },
      })
    }
    return msg
  }

  async getStats() {
    const [byStatus, byPriority, unassigned] = await Promise.all([
      this.prisma.supportTicket.groupBy({ by: ['status'], _count: { id: true } }),
      this.prisma.supportTicket.groupBy({ by: ['priority'], _count: { id: true } }),
      this.prisma.supportTicket.count({ where: { assignedTo: null, status: { notIn: [TicketStatus.CLOSED, TicketStatus.RESOLVED] } } }),
    ])
    return { byStatus, byPriority, unassigned }
  }
}
