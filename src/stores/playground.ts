import { create } from 'zustand'
import {
  buildVariables,
  createDefaultRequest,
  type Environment,
  type EnvironmentPatch,
  type KeyValueEntry,
  type SavedRequest,
  type SavedRequestPatch
} from '@/domain/request'
import {
  getLocalAdapter,
  isStorageError,
  type LocalStorageAdapter,
  type StorageErrorCode
} from '@/storage'
import { executeRequest, prepareRequest, type ExecutionResult } from '@/runtime/request-runner'
import { useWorkspaceStore } from './workspace'

export type PlaygroundErrorCode =
  | StorageErrorCode
  | 'empty_url'
  | 'invalid_url'
  | 'network'
  | 'aborted'
  | 'invalid_request'
  | 'unknown'

export type PlaygroundResult<T> = { ok: true; value: T } | { ok: false; code: PlaygroundErrorCode }

export type ResponseState = ExecutionResult

export interface ResponseErrorState {
  kind: 'network' | 'aborted' | 'invalid_request'
  message: string
  code?: string
}

export interface HistoryEntry {
  id: string
  at: string
  name: string
  method: SavedRequest['method']
  url: string
  status: number | null
  statusText?: string
  durationMs: number
  ok: boolean
  error?: string
}

export const HISTORY_LIMIT = 20

export interface PlaygroundState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  loadError: string | null
  savedRequests: SavedRequest[]
  environments: Environment[]
  activeEnvironmentId: string | null
  /** Variables de sesión: solo memoria, nunca en nodi:v1. */
  sessionVariables: KeyValueEntry[]
  current: SavedRequest
  dirty: boolean
  sending: boolean
  response: ResponseState | null
  responseError: ResponseErrorState | null
  lastMissing: string[]
  history: HistoryEntry[]

  init: () => Promise<void>
  newRequest: () => void
  selectRequest: (id: string) => Promise<void>
  updateCurrent: (patch: Partial<SavedRequest>) => void
  saveCurrent: () => Promise<PlaygroundResult<SavedRequest>>
  duplicateCurrent: () => Promise<PlaygroundResult<SavedRequest>>
  deleteSaved: (id: string) => Promise<PlaygroundResult<void>>

  setActiveEnvironment: (id: string | null) => void
  createEnvironment: (name: string) => Promise<PlaygroundResult<Environment>>
  updateEnvironment: (id: string, patch: EnvironmentPatch) => Promise<PlaygroundResult<Environment>>
  deleteEnvironment: (id: string) => Promise<PlaygroundResult<void>>
  setSessionVariables: (rows: KeyValueEntry[]) => void

  send: () => Promise<void>
  cancel: () => void
  clearHistory: () => void
  clearResponse: () => void
}

export interface PlaygroundStoreDeps {
  adapter?: LocalStorageAdapter
  fetchImpl?: typeof fetch
  onStorageError?: (code: StorageErrorCode) => Promise<void> | void
  now?: () => number
}

function draftRequest(): SavedRequest {
  return { ...createDefaultRequest(), id: '' }
}

function cloneRequest(request: SavedRequest): SavedRequest {
  return JSON.parse(JSON.stringify(request)) as SavedRequest
}

function initialData() {
  return {
    status: 'idle' as const,
    loadError: null as string | null,
    savedRequests: [] as SavedRequest[],
    environments: [] as Environment[],
    activeEnvironmentId: null as string | null,
    sessionVariables: [] as KeyValueEntry[],
    current: draftRequest(),
    dirty: false,
    sending: false,
    response: null as ResponseState | null,
    responseError: null as ResponseErrorState | null,
    lastMissing: [] as string[],
    history: [] as HistoryEntry[]
  }
}

/**
 * Store del Playground (F6, modo local). Las peticiones y entornos se guardan
 * en `nodi:v1`; las variables de sesión y el historial viven solo en memoria.
 */
export function createPlaygroundStore(deps: PlaygroundStoreDeps = {}) {
  const getAdapter = (): LocalStorageAdapter => deps.adapter ?? getLocalAdapter()

  return create<PlaygroundState>()((set, get) => {
    let abortController: AbortController | null = null
    let historyCounter = 0

    const handleStorageError = async (error: unknown): Promise<PlaygroundResult<never>> => {
      if (isStorageError(error)) {
        if (error.code === 'quota_exceeded') {
          try {
            await deps.onStorageError?.(error.code)
          } catch {
            /* el diálogo de cuota es best-effort */
          }
        }
        return { ok: false, code: error.code }
      }
      return { ok: false, code: 'unknown' }
    }

    const refreshCollections = async (): Promise<void> => {
      const adapter = getAdapter()
      const [savedRequests, environments] = await Promise.all([
        adapter.listRequests(),
        adapter.listEnvironments()
      ])
      const activeId = get().activeEnvironmentId
      const nextActive =
        activeId && environments.some((env) => env.id === activeId)
          ? activeId
          : (environments[0]?.id ?? null)
      set({ savedRequests, environments, activeEnvironmentId: nextActive })
    }

    const nextHistoryId = (): string => {
      historyCounter += 1
      return `hist-${Date.now()}-${historyCounter}`
    }

    return {
      ...initialData(),

      async init() {
        if (get().status === 'loading' || get().status === 'ready') return
        set({ status: 'loading', loadError: null })
        try {
          await refreshCollections()
          set({ status: 'ready' })
        } catch (error) {
          set({
            status: 'error',
            loadError: isStorageError(error) ? error.message : 'No se pudo cargar el Playground.'
          })
        }
      },

      newRequest() {
        set({
          current: draftRequest(),
          dirty: false,
          response: null,
          responseError: null,
          lastMissing: []
        })
      },

      async selectRequest(id) {
        try {
          const request = await getAdapter().getRequest(id)
          if (!request) return
          set({
            current: request,
            dirty: false,
            response: null,
            responseError: null,
            lastMissing: []
          })
        } catch {
          /* mantiene la petición actual */
        }
      },

      updateCurrent(patch) {
        const current = get().current
        set({
          current: {
            ...current,
            ...patch,
            id: current.id,
            createdAt: current.createdAt,
            updatedAt: current.updatedAt
          },
          dirty: true
        })
      },

      async saveCurrent() {
        const current = get().current
        const name = current.name.trim()
        if (name.length === 0) return { ok: false, code: 'invalid_input' }
        const payload: SavedRequestPatch = {
          name,
          method: current.method,
          url: current.url,
          params: current.params,
          headers: current.headers,
          body: current.body,
          auth: current.auth,
          folder: current.folder ?? null
        }
        try {
          const adapter = getAdapter()
          const saved = current.id
            ? await adapter.updateRequest(current.id, payload)
            : await adapter.createRequest({
                name,
                method: current.method,
                url: current.url,
                params: current.params,
                headers: current.headers,
                body: current.body,
                auth: current.auth,
                folder: current.folder ?? null
              })
          set({ current: cloneRequest(saved), dirty: false })
          await refreshCollections()
          return { ok: true, value: cloneRequest(saved) }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      async duplicateCurrent() {
        const current = get().current
        const base = current.name.trim().length > 0 ? current.name.trim() : 'Petición'
        const suffix = ' (copia)'
        const name =
          base.length + suffix.length <= 120
            ? `${base}${suffix}`
            : `${base.slice(0, 120 - suffix.length)}${suffix}`
        try {
          const created = await getAdapter().createRequest({
            name,
            method: current.method,
            url: current.url,
            params: current.params,
            headers: current.headers,
            body: current.body,
            auth: current.auth,
            folder: current.folder ?? null
          })
          set({ current: cloneRequest(created), dirty: false })
          await refreshCollections()
          return { ok: true, value: cloneRequest(created) }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      async deleteSaved(id) {
        try {
          await getAdapter().deleteRequest(id)
          await refreshCollections()
          if (get().current.id === id) {
            set({
              current: draftRequest(),
              dirty: false,
              response: null,
              responseError: null,
              lastMissing: []
            })
          }
          return { ok: true, value: undefined }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      setActiveEnvironment(id) {
        const exists = id === null || get().environments.some((env) => env.id === id)
        set({ activeEnvironmentId: exists ? id : null })
      },

      async createEnvironment(name) {
        const trimmed = name.trim()
        if (trimmed.length === 0) return { ok: false, code: 'invalid_input' }
        try {
          const created = await getAdapter().createEnvironment({ name: trimmed, variables: [] })
          await refreshCollections()
          set({ activeEnvironmentId: created.id })
          return { ok: true, value: created }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      async updateEnvironment(id, patch) {
        try {
          const updated = await getAdapter().updateEnvironment(id, patch)
          await refreshCollections()
          return { ok: true, value: updated }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      async deleteEnvironment(id) {
        try {
          await getAdapter().deleteEnvironment(id)
          await refreshCollections()
          return { ok: true, value: undefined }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      setSessionVariables(rows) {
        set({ sessionVariables: rows.map((row) => ({ ...row })) })
      },

      async send() {
        if (get().sending) return
        const state = get()
        const activeEnvironment =
          state.environments.find((env) => env.id === state.activeEnvironmentId) ?? null
        const sessionMap: Record<string, string> = {}
        for (const row of state.sessionVariables) {
          if (!row.enabled) continue
          const key = row.key.trim()
          if (key.length === 0) continue
          sessionMap[key] = row.value
        }
        const variables = buildVariables(activeEnvironment, sessionMap)
        const prepared = prepareRequest(state.current, variables)

        if (!prepared.ok) {
          set({
            response: null,
            responseError: {
              kind: 'invalid_request',
              code: prepared.error.code,
              message: prepared.error.message
            },
            lastMissing: []
          })
          return
        }

        const startedAt = new Date().toISOString()
        const requestSnapshot = state.current
        const controller = new AbortController()
        abortController = controller
        set({
          sending: true,
          response: null,
          responseError: null,
          lastMissing: prepared.value.missing
        })

        const outcome = await executeRequest(prepared.value, {
          fetchImpl: deps.fetchImpl,
          signal: controller.signal,
          now: deps.now
        })
        if (abortController === controller) abortController = null

        if (outcome.ok) {
          const result = outcome.value
          const entry: HistoryEntry = {
            id: nextHistoryId(),
            at: startedAt,
            name: requestSnapshot.name,
            method: result.method,
            url: result.url,
            status: result.status,
            statusText: result.statusText,
            durationMs: result.durationMs,
            ok: result.responseOk
          }
          set({
            sending: false,
            response: result,
            responseError: null,
            history: [entry, ...get().history].slice(0, HISTORY_LIMIT)
          })
          return
        }

        const entry: HistoryEntry = {
          id: nextHistoryId(),
          at: startedAt,
          name: requestSnapshot.name,
          method: prepared.value.method,
          url: prepared.value.url,
          status: null,
          durationMs: 0,
          ok: false,
          error: outcome.error.kind === 'aborted' ? 'Cancelada' : outcome.error.message
        }
        set({
          sending: false,
          response: null,
          responseError: {
            kind: outcome.error.kind,
            message: outcome.error.message
          },
          history: [entry, ...get().history].slice(0, HISTORY_LIMIT)
        })
      },

      cancel() {
        abortController?.abort()
      },

      clearHistory() {
        set({ history: [] })
      },

      clearResponse() {
        set({ response: null, responseError: null, lastMissing: [] })
      }
    }
  })
}

export const usePlaygroundStore = createPlaygroundStore({
  onStorageError: (code) =>
    code === 'quota_exceeded' ? useWorkspaceStore.getState().reportQuotaExceeded() : undefined
})

/** Utilidad para tests. */
export function resetPlaygroundStore(): void {
  usePlaygroundStore.setState(initialData())
}
