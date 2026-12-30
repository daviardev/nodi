import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type CSSProperties,
  type ReactNode
} from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { es } from '@/i18n/es'
import {
  ISLAND_DEFAULT_DURATION_MS,
  ISLAND_EXIT_MS,
  initialIslandState,
  islandReducer,
  type IslandNotice,
  type IslandTone
} from '@/lib/island-machine'

export type ToastTone = IslandTone

export interface ToastOptions {
  tone?: ToastTone
  durationMs?: number
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void
  dismiss: (id?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle
} as const

/**
 * Proveedor de la isla dinámica flotante del workspace. Conserva la API
 * `useToast()` para que cada acción publique avisos (guardado, error, fin de
 * proceso…) sin pintar notificaciones persistentes: la isla permanece oculta
 * hasta que hay un aviso y se retira con una animación suave.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(islandReducer, initialIslandState)
  const counter = useRef(0)
  const notice = state.notice

  const dismiss = useCallback((id?: string) => {
    dispatch({ type: 'dismiss', id })
  }, [])

  const toast = useCallback((message: string, options: ToastOptions = {}) => {
    counter.current += 1
    const item: IslandNotice = {
      id: `island-${counter.current}`,
      message,
      tone: options.tone ?? 'info',
      durationMs: Math.max(600, options.durationMs ?? ISLAND_DEFAULT_DURATION_MS)
    }
    dispatch({ type: 'show', notice: item })
  }, [])

  useEffect(() => {
    if (state.phase !== 'visible' || !notice) return
    const timer = setTimeout(() => {
      dispatch({ type: 'dismiss', id: notice.id })
    }, notice.durationMs)
    return () => clearTimeout(timer)
  }, [state.phase, notice])

  useEffect(() => {
    if (state.phase !== 'leaving') return
    const timer = setTimeout(() => dispatch({ type: 'exit' }), ISLAND_EXIT_MS)
    return () => clearTimeout(timer)
  }, [state.phase])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])
  const ToneIcon = notice ? TONE_ICONS[notice.tone] : null

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className={`ui-island-dock${
          state.phase === 'visible' ? ' is-visible' : state.phase === 'leaving' ? ' is-leaving' : ''
        }`}
        aria-live="polite"
        aria-atomic="true"
      >
        {notice && ToneIcon ? (
          <div
            key={notice.id}
            className={`ui-island ui-toast ui-island--${notice.tone} ui-toast--${notice.tone}`}
            role="status"
            data-tone={notice.tone}
            data-state={state.phase}
            style={{ '--island-duration': `${notice.durationMs}ms` } as CSSProperties}
          >
            <span className="ui-island__icon" aria-hidden="true">
              <ToneIcon size={15} />
            </span>
            <span className="ui-island__message ui-toast__message">{notice.message}</span>
            <button
              type="button"
              className="ui-island__close ui-toast__close"
              aria-label={es.common.close}
              onClick={() => dismiss(notice.id)}
            >
              <X size={13} aria-hidden="true" />
            </button>
            <span className="ui-island__progress" aria-hidden="true" />
          </div>
        ) : null}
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
