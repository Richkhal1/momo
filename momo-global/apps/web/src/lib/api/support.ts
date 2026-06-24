import apiClient from '../api-client'
import type { SupportTicket, SupportTicketMessage, PaginatedResponse } from '../types'

export async function createTicket(data: {
  subject: string
  message: string
  priority?: string
  attachments?: unknown[]
}): Promise<SupportTicket> {
  const res = await apiClient.post('/support/tickets', data)
  return res.data
}

export async function getTickets(query?: {
  status?: string
  priority?: string
  page?: number
  limit?: number
}): Promise<PaginatedResponse<SupportTicket>> {
  const res = await apiClient.get('/support/tickets', { params: query })
  return res.data
}

export async function getTicket(id: string): Promise<SupportTicket & { messages: SupportTicketMessage[] }> {
  const res = await apiClient.get(`/support/tickets/${id}`)
  return res.data
}

export async function replyToTicket(ticketId: string, data: { message: string; attachments?: unknown[] }): Promise<SupportTicketMessage> {
  const res = await apiClient.post(`/support/tickets/${ticketId}/reply`, data)
  return res.data
}

export async function updateTicketStatus(ticketId: string, status: string): Promise<SupportTicket> {
  const res = await apiClient.patch(`/support/tickets/${ticketId}/status`, { status })
  return res.data
}
