'use client'

import { useUIStore, type Toast as ToastType } from '@/stores/ui-store'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

const variantStyles: Record<ToastType['type'], string> = {
  success: 'border-emerald-500/30 bg-emerald-500/10',
  error: 'border-red-500/30 bg-red-500/10',
  info: 'border-blue-500/30 bg-blue-500/10',
  warning: 'border-yellow-500/30 bg-yellow-500/10',
}

const iconColors: Record<ToastType['type'], string> = {
  success: 'text-emerald-400',
  error: 'text-red-400',
  info: 'text-blue-400',
  warning: 'text-yellow-400',
}

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts)
  const removeToast = useUIStore((s) => s.removeToast)

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border p-4 shadow-lg backdrop-blur-md animate-in slide-in-from-right-5 fade-in',
            variantStyles[toast.type],
          )}
        >
          <div className="flex-1 min-w-0">
            <p className={cn('text-sm font-medium', iconColors[toast.type])}>{toast.title}</p>
            {toast.description && (
              <p className="mt-1 text-xs text-muted-foreground">{toast.description}</p>
            )}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-white transition-colors"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  )
}
