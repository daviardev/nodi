import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { X } from 'lucide-react'
import { es } from '@/i18n/es'

export type ToastTone = 'info' | 'success' | 'warning' | 'error'

export interface ToastOptions {
  tone?: ToastTone
  durationMs?: number
}

interface ToastItem {
  id: string
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const counter = useRef(0)

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((items) => items.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      counter.current += 1
      const id = `toast-${counter.current}`
      const item: ToastItem = { id, message, tone: options.tone ?? 'info' }
      setToasts((items) => [...items.slice(-3), item])
      const timer = setTimeout(() => dismiss(id), options.durationMs ?? 4000)
      timers.current.set(id, timer)
    },
    [dismiss]
  )

  useEffect(() => {
    const map = timers.current
    return () => {
      map.forEach((timer) => clearTimeout(timer))
      map.clear()
    }
  }, [])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ui-toaster" aria-live="polite" aria-atomic="false">
        {toasts.map((item) => (
          <div key={item.id} className={`ui-toast ui-toast--${item.tone}`} role="status">
            <span>{item.message}</span>
            <button
              type="button"
              className="ui-toast__close"
              aria-label={es.common.close}
              onClick={() => dismiss(item.id)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast debe usarse dentro de <ToastProvider>.')
  }
  return context
}
