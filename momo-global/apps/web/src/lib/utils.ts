import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency = 'GHS'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(date: string | Date, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (format === 'relative') {
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  if (format === 'long') {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatPhone(phone: string): string {
  if (phone.startsWith('+233')) {
    return `0${phone.slice(4)}`
  }
  return phone
}

export function maskCardNumber(pan: string): string {
  return `**** **** **** ${pan.slice(-4)}`
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    SUCCESS: 'text-green-500 bg-green-500/10',
    FAILED: 'text-red-500 bg-red-500/10',
    PENDING: 'text-yellow-500 bg-yellow-500/10',
    REVERSED: 'text-orange-500 bg-orange-500/10',
    EXPIRED: 'text-gray-500 bg-gray-500/10',
    ACTIVE: 'text-green-500 bg-green-500/10',
    FROZEN: 'text-blue-500 bg-blue-500/10',
    CLOSED: 'text-gray-500 bg-gray-500/10',
    INACTIVE: 'text-gray-500 bg-gray-500/10',
    OPEN: 'text-blue-500 bg-blue-500/10',
    IN_PROGRESS: 'text-yellow-500 bg-yellow-500/10',
    RESOLVED: 'text-green-500 bg-green-500/10',
    WAITING_ON_CUSTOMER: 'text-purple-500 bg-purple-500/10',
  }
  return colors[status] || 'text-gray-500 bg-gray-500/10'
}

export function getTransactionTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    DEPOSIT: 'arrow-down-left',
    WITHDRAWAL: 'arrow-up-right',
    TRANSFER: 'arrows-left-right',
    CARD_TOPUP: 'credit-card',
    SUBSCRIPTION_PAYMENT: 'repeat',
    REFERRAL_REWARD: 'gift',
    REFUND: 'rotate-ccw',
    FEE: 'receipt',
    REVERSAL: 'rotate-ccw',
  }
  return icons[type] || 'circle'
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}
