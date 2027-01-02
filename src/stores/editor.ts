import { create } from 'zustand'
import type { LocalStorageAdapter } from '@/storage/local'
import type { DataValue, FormatId, NodeDocument } from '@/domain/node/types'
import { getLocalAdapter, isStorageError, type StorageErrorCode } from '@/storage'
import { useWorkspaceStore } from './workspace'

export const EDITOR_HISTORY_LIMIT = 50
export const AUTOSAVE_DEBOUNCE_MS = 600

export type EditorLoadStatus = 'idle' | 'loading' | 'ready' | 'not-found' | 'error'
export type EditorSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface EditorSnapshot {
  name: string
  format: FormatId
  data: DataValue
}

export interface EditorState {
  status: EditorLoadStatus
  node: NodeDocument | null
  loadError: string | null
  past: EditorSnapshot[]
  future: EditorSnapshot[]
  dirty: boolean
  saveStatus: EditorSaveStatus
  saveError: StorageErrorCode | 'unknown' | null
  loadedId: string | null

  loadNode: (id: string) => Promise<void>
  setName: (name: string) => void
  setFormat: (format: FormatId) => void
  updateData: (data: DataValue) => void
  undo: () => void
  redo: () => void
  flushSave: () => Promise<void>
  reset: () => void
}

export interface EditorStoreDeps {
  adapter?: LocalStorageAdapter
  onSaved?: () => Promise<void> | void
  onSaveError?: (code: StorageErrorCode | 'unknown') => Promise<void> | void
  debounceMs?: number
}

function initialData() {
  return {
    status: 'idle' as EditorLoadStatus,
    node: null as NodeDocument | null,
    loadError: null as string | null,
    past: [] as EditorSnapshot[],
    future: [] as EditorSnapshot[],
    dirty: false,
    saveStatus: 'idle' as EditorSaveStatus,
    saveError: null as StorageErrorCode | 'unknown' | null,
    loadedId: null as string | null
  }
}

function snapshotOf(node: NodeDocument): EditorSnapshot {
  return { name: node.name, format: node.format, data: node.data }
}

/**
 * Store del editor (F3). Mantiene el nodo abierto, historial undo/redo
 * (máx. 50 snapshots, en memoria) y autosave con debounce de 600 ms.
 */
export function createEditorStore(deps: EditorStoreDeps = {}) {
  const getAdapter = (): LocalStorageAdapter => deps.adapter ?? getLocalAdapter()
  const debounceMs = deps.debounceMs ?? AUTOSAVE_DEBOUNCE_MS

  return create<EditorState>()((set, get) => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let saveInFlight: Promise<void> | null = null
    let loadToken = 0

    const notifySaved = async (): Promise<void> => {
      try {
        await deps.onSaved?.()
      } catch {
        /* refrescar resúmenes es best-effort */
      }
    }

    const notifyError = async (code: StorageErrorCode | 'unknown'): Promise<void> => {
      try {
        await deps.onSaveError?.(code)
      } catch {
        /* no bloquea el estado de guardado */
      }
    }

    const clearTimer = (): void => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }

    const scheduleAutosave = (): void => {
      clearTimer()
      timer = setTimeout(() => {
        timer = null
        void flushSave()
      }, debounceMs)
    }

    const applyEdit = (patch: Partial<EditorSnapshot>): void => {
      const state = get()
      const node = state.node
      if (!node || state.status !== 'ready') return

      const past = [...state.past, snapshotOf(node)].slice(-EDITOR_HISTORY_LIMIT)
      set({
        node: { ...node, ...patch },
        past,
        future: [],
        dirty: true,
        saveStatus: 'saving',
        saveError: null
      })
      scheduleAutosave()
    }

    async function flushSave(): Promise<void> {
      clearTimer()
      if (saveInFlight) {
        await saveInFlight
        if (get().dirty && get().saveStatus !== 'error') await flushSave()
        return
      }

      const run = async (): Promise<void> => {
        for (;;) {
          const state = get()
          const node = state.node
          if (!node || !state.dirty || state.status !== 'ready') break

          const snapshot = snapshotOf(node)
          set({ saveStatus: 'saving', saveError: null })
          try {
            const updated = await getAdapter().updateNode(node.id, snapshot, {
              baseUpdatedAt: node.updatedAt
            })
            const current = get().node
            if (current && current.id === updated.id) {
              const same =
                current.name === snapshot.name &&
                current.format === snapshot.format &&
                current.data === snapshot.data
              set({
                node: { ...current, updatedAt: updated.updatedAt },
                dirty: !same,
                saveStatus: same ? 'saved' : 'saving',
                saveError: null
              })
            }
            await notifySaved()
          } catch (error) {
            const code = isStorageError(error) ? error.code : 'unknown'
            set({ saveStatus: 'error', saveError: code })
            await notifyError(code)
            break
          }
        }
      }

      saveInFlight = run()
      try {
        await saveInFlight
      } finally {
        saveInFlight = null
      }
    }

    return {
      ...initialData(),

      async loadNode(id) {
        const token = ++loadToken
        await flushSave()
        if (token !== loadToken) return
        clearTimer()

        set({
          status: 'loading',
          node: null,
          loadError: null,
          past: [],
          future: [],
          dirty: false,
          saveStatus: 'idle',
          saveError: null,
          loadedId: id
        })

        try {
          const node = await getAdapter().getNode(id)
          if (token !== loadToken) return
          if (!node) {
            set({ status: 'not-found', node: null })
            return
          }
          set({
            status: 'ready',
            node,
            past: [],
            future: [],
            dirty: false,
            saveStatus: 'saved',
            saveError: null,
            loadedId: id
          })
        } catch (error) {
          if (token !== loadToken) return
          set({
            status: 'error',
            loadError: isStorageError(error) ? error.message : 'No se pudo cargar el nodo.'
          })
        }
      },

      setName(name) {
        const node = get().node
        if (!node || node.name === name) return
        applyEdit({ name })
      },

      setFormat(format) {
        const node = get().node
        if (!node || node.format === format) return
        applyEdit({ format })
      },

      updateData(data) {
        const node = get().node
        if (!node || node.data === data) return
        applyEdit({ data })
      },

      undo() {
        const state = get()
        const node = state.node
        if (!node || state.past.length === 0) return
        const previous = state.past[state.past.length - 1] as EditorSnapshot
        const future = [snapshotOf(node), ...state.future].slice(0, EDITOR_HISTORY_LIMIT)
        set({
          node: { ...node, ...previous },
          past: state.past.slice(0, -1),
          future,
          dirty: true,
          saveStatus: 'saving',
          saveError: null
        })
        scheduleAutosave()
      },

      redo() {
        const state = get()
        const node = state.node
        if (!node || state.future.length === 0) return
        const next = state.future[0] as EditorSnapshot
        const past = [...state.past, snapshotOf(node)].slice(-EDITOR_HISTORY_LIMIT)
        set({
          node: { ...node, ...next },
          past,
          future: state.future.slice(1),
          dirty: true,
          saveStatus: 'saving',
          saveError: null
        })
        scheduleAutosave()
      },

      flushSave,

      reset() {
        loadToken += 1
        clearTimer()
        set(initialData())
      }
    }
  })
}

export const useEditorStore = createEditorStore({
  onSaved: () => useWorkspaceStore.getState().refresh(),
  onSaveError: (code) =>
    code === 'quota_exceeded'
      ? useWorkspaceStore.getState().reportQuotaExceeded()
      : Promise.resolve()
})

/** Utilidad para tests. */
export function resetEditorStore(): void {
  useEditorStore.getState().reset()
}
