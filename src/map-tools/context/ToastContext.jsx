import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react'

const listeners = new Set()
let toasts = []
let counter = 0

function notify() {
  const snapshot = [...toasts]
  listeners.forEach((fn) => fn(snapshot))
}

function addToast(type, message, options = {}) {
  const id = options.id ?? `mlt-toast-${++counter}`
  const duration = options.duration ?? 3200
  const item = {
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
  success: (message, options) => addToast('success', message, options),
  info: (message, options) => addToast('info', message, options),
  error: (message, options) => addToast('error', message, options),
  dismiss: (id) => {
    toasts = id ? toasts.filter((t) => t.id !== id) : []
    notify()
  },
}

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
}

export function Toaster({ isDark = false }) {
  const [items, setItems] = useState([])

  useEffect(() => {
    listeners.add(setItems)
    return () => listeners.delete(setItems)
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
