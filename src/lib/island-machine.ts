export type IslandTone = 'info' | 'success' | 'warning' | 'error'

export interface IslandNotice {
  id: string
  message: string
  tone: IslandTone
  durationMs: number
  /** Motivo o contexto extra que se despliega al expandir la isla. */
  detail?: string
  /** Etiqueta de acción rápida (p. ej. Deshacer). */
  actionLabel?: string
}

export type IslandPhase = 'idle' | 'visible' | 'leaving'

export interface IslandState {
  phase: IslandPhase
  notice: IslandNotice | null
}

export type IslandEvent =
  | { type: 'show'; notice: IslandNotice }
  | { type: 'dismiss'; id?: string }
  | { type: 'exit' }
  | { type: 'clear' }

export const ISLAND_EXIT_MS = 260
export const ISLAND_DEFAULT_DURATION_MS = 3600

export const initialIslandState: IslandState = { phase: 'idle', notice: null }

/**
 * Máquina de estados de la isla dinámica del workspace:
 * idle (oculta) → visible (aviso activo) → leaving (animación de salida) → idle.
 * Un nuevo aviso reemplaza al actual y reinicia la animación de entrada.
 */
export function islandReducer(state: IslandState, event: IslandEvent): IslandState {
  switch (event.type) {
    case 'show':
      return { phase: 'visible', notice: event.notice }
    case 'dismiss': {
      if (state.phase !== 'visible' || !state.notice) return state
      if (event.id && event.id !== state.notice.id) return state
      return { phase: 'leaving', notice: state.notice }
    }
    case 'exit':
      if (state.phase !== 'leaving') return state
      return initialIslandState
    case 'clear':
      return initialIslandState
    default:
      return state
  }
}
