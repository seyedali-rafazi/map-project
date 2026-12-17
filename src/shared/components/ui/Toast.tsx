import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react'

export interface ToastOptions {
  id?: string
  duration?: number
  description?: string
}

interface ToastItem {
  id: string
  type: 'success' | 'info' | 'error'
  message: string
  description?: string
}

const listeners = new Set<(items: ToastItem[]) => void>()
let toasts: ToastItem[] = []
let counter = 0

function notify(): void {
  const snapshot = [...toasts]
  listeners.forEach((fn) => fn(snapshot))
}

function addToast(
  type: ToastItem['type'],
  message: string,
  options: ToastOptions = {}
): string {
  const id = options.id ?? `mlt-toast-${++counter}`
  const duration = options.duration ?? 3200
  const item: ToastItem = {
    id,
    type,
    message,
    description: options.description,
  }

  toasts = [...toasts.filter((t) => t.id !== id), item]
  notify()

  if (duration > 0) {
    window.setTimeout(() => {
      toast.dismiss(id)
    }, duration)
  }

  return id
}

export const toast = {
  success: (message: string, options?: ToastOptions) =>
    addToast('success', message, options),
  info: (message: string, options?: ToastOptions) =>
    addToast('info', message, options),
  error: (message: string, options?: ToastOptions) =>
    addToast('error', message, options),
  dismiss: (id?: string) => {
    toasts = id ? toasts.filter((t) => t.id !== id) : []
    notify()
  },
}

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
} as const

export function Toaster({ isDark = false }: { isDark?: boolean }) {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    listeners.add(setItems)
    return () => {
      listeners.delete(setItems)
    }
  }, [])

  if (items.length === 0) return null

  return createPortal(
    <div className="mlt-toast-container" aria-live="polite">
      {items.map((item) => {
        const Icon = ICONS[item.type] || Info
        return (
          <div
            key={item.id}
            className={`mlt-toast mlt-toast-${item.type} ${isDark ? 'mlt-dark' : ''}`}
          >
            <Icon size={16} className="mlt-toast-icon" />
            <div className="mlt-toast-body">
              <div className="mlt-toast-title">{item.message}</div>
              {item.description && (
                <div className="mlt-toast-desc">{item.description}</div>
              )}
            </div>
            <button
              type="button"
              className="mlt-toast-close"
              onClick={() => toast.dismiss(item.id)}
              aria-label="Dismiss"
            >
              <X size={13} />
            </button>
          </div>
        )
      })}
    </div>,
    document.body
  )
}
