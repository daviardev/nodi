import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode
} from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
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
  /** Explicación adicional que se muestra al expandir la isla. */
  detail?: string
  /** Acción rápida opcional (p. ej. Deshacer un borrado). */
  action?: { label: string; onClick: () => void }
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void
  dismiss: (id?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)
const islandCopy = es.app.island

const TONE_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle
} as const

/**
 * Proveedor de la isla dinámica flotante del workspace. La píldora permanece
 * oculta hasta que una acción publica un aviso; al pasar el cursor o enfocar
 * se expande con una animación suave para mostrar el motivo completo y se
 * pausa el cierre automático mientras está abierta.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(islandReducer, initialIslandState)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const counter = useRef(0)
  const notice = state.notice
  const paused = hovered || focused
  const remainingRef = useRef(ISLAND_DEFAULT_DURATION_MS)
  const noticeIdRef = useRef<string | null>(null)
  const actionsRef = useRef(new Map<string, () => void>())

  const dismiss = useCallback((id?: string) => {
    dispatch({ type: 'dismiss', id })
  }, [])

  const toast = useCallback((message: string, options: ToastOptions = {}) => {
    counter.current += 1
    const id = `island-${counter.current}`
    const item: IslandNotice = {
      id,
      message: localizeMessage(message),
      tone: options.tone ?? 'info',
      durationMs: Math.max(600, options.durationMs ?? ISLAND_DEFAULT_DURATION_MS),
      ...(options.detail ? { detail: options.detail } : {}),
      ...(options.action ? { actionLabel: options.action.label } : {})
    }
    if (options.action) actionsRef.current.set(id, options.action.onClick)
    dispatch({ type: 'show', notice: item })
  }, [])

  useEffect(() => {
    if (!notice) return
    if (notice.id !== noticeIdRef.current) {
      noticeIdRef.current = notice.id
      remainingRef.current = notice.durationMs
    }
  }, [notice])

  useEffect(() => {
    if (state.phase !== 'visible' || !notice || paused) return
    const startedAt = Date.now()
    const timer = setTimeout(() => {
      dispatch({ type: 'dismiss', id: notice.id })
    }, remainingRef.current)
    return () => {
      clearTimeout(timer)
      const elapsed = Date.now() - startedAt
      remainingRef.current = Math.max(400, remainingRef.current - elapsed)
    }
  }, [state.phase, notice, paused])

  useEffect(() => {
    if (state.phase !== 'leaving') return
    const timer = setTimeout(() => dispatch({ type: 'exit' }), ISLAND_EXIT_MS)
    return () => clearTimeout(timer)
  }, [state.phase])

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target instanceof Node && event.currentTarget.contains(event.target)) {
      setFocused(true)
    }
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
      setFocused(false)
    }
  }

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])
  const ToneIcon = notice ? TONE_ICONS[notice.tone] : null
  const expanded = Boolean(notice) && paused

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
            className={`ui-island ui-toast ui-island--${notice.tone} ui-toast--${notice.tone}${
              expanded ? ' is-expanded' : ''
            }`}
            role="status"
            tabIndex={0}
            data-tone={notice.tone}
            data-state={state.phase}
            style={{ '--island-duration': `${notice.durationMs}ms` } as CSSProperties}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={handleFocus}
            onBlur={handleBlur}
          >
            <div className="ui-island__summary">
              <span className="ui-island__icon" aria-hidden="true">
                <ToneIcon size={15} />
              </span>
              <span className="ui-island__message ui-toast__message">{notice.message}</span>
              {notice.actionLabel ? (
                <button
                  type="button"
                  className="ui-island__action"
                  onClick={() => {
                    const action = actionsRef.current.get(notice.id)
                    dismiss(notice.id)
                    action?.()
                  }}
                >
                  {notice.actionLabel}
                </button>
              ) : null}
              <button
                type="button"
                className="ui-island__close ui-toast__close"
                aria-label={es.common.close}
                onClick={() => dismiss(notice.id)}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
            <div className="ui-island__details" aria-hidden={!expanded}>
              <div className="ui-island__details-inner">
                <span className="ui-island__tone">{islandCopy.tones[notice.tone]}</span>
                <p className="ui-island__detail">
                  {notice.detail ?? islandCopy.notes[notice.tone]}
                </p>
              </div>
            </div>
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
