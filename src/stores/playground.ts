import { create } from 'zustand'
import type { LocalStorageAdapter } from '@/storage/local'
import {
  buildVariables,
  createDefaultRequest,
  type Environment,
  type EnvironmentPatch,
  type EnvironmentVariable,
  type HistoryRequestSnapshot,
  type KeyValueEntry,
  type MockResponse,
  type NewSavedRequestInput,
  type RequestMethod,
  type SavedRequest,
  type SavedRequestPatch,
  type StoredHistoryEntry
} from '@/domain/request'
import { getLocalAdapter, isStorageError, type StorageErrorCode } from '@/storage'
import { executeRequest, prepareRequest, type ExecutionResult } from '@/runtime/request-runner'
import {
  buildLocalEndpointRequest,
  isLocalApiCandidate,
  listLocalApis,
  resolveLocalApiCall,
  type LocalApiEntry
} from '@/runtime/api-playground'
import { evaluateAssertions, extractVariables, itemPassed } from '@/domain/runner/assertions'
import type { RunnerReport, RunnerResponse, RunItemResult } from '@/domain/runner/types'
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

export type HistoryEntry = StoredHistoryEntry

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
  localApis: LocalApiEntry[]
  mockEnabled: boolean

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
  setSessionVariable: (key: string, value: string) => void
  importEnvironment: (input: {
    name: string
    variables: EnvironmentVariable[]
  }) => Promise<PlaygroundResult<Environment>>

  refreshLocalApis: () => Promise<void>
  useLocalEndpoint: (apiId: string, endpointId: string) => Promise<boolean>

  send: () => Promise<void>
  cancel: () => void
  clearHistory: () => void
  toggleHistoryFavorite: (id: string) => void
  replayHistory: (id: string) => void
  clearResponse: () => void

  setMockEnabled: (enabled: boolean) => void
  saveMockFromResponse: () => boolean
  clearMock: () => void
  importRequests: (requests: NewSavedRequestInput[]) => Promise<PlaygroundResult<number>>

  runnerRunning: boolean
  runnerReport: RunnerReport | null
  runCollection: (options?: RunnerCollectionOptions) => Promise<RunnerReport | null>
  clearRunnerReport: () => void
}

export interface RunnerCollectionOptions {
  folder?: string | null
  ids?: string[]
  scope?: string
}

export interface PlaygroundStoreDeps {
  adapter?: LocalStorageAdapter
  fetchImpl?: typeof fetch
  /** Origen para detectar URLs locales; por defecto `location.origin`. */
  origin?: string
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
    history: [] as HistoryEntry[],
    localApis: [] as LocalApiEntry[],
    mockEnabled: false,
    runnerRunning: false,
    runnerReport: null as RunnerReport | null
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

    const persistHistory = (entries: HistoryEntry[]): void => {
      void getAdapter()
        .saveRequestHistory(entries)
        .catch(() => undefined)
    }

    const snapshotRequest = (request: SavedRequest): HistoryRequestSnapshot =>
      JSON.parse(
        JSON.stringify({
          method: request.method,
          url: request.url,
          params: request.params,
          headers: request.headers,
          body: request.body,
          auth: request.auth,
          folder: request.folder ?? null
        })
      ) as HistoryRequestSnapshot

    const appendHistory = (entry: HistoryEntry): void => {
      const next = [entry, ...get().history].slice(0, HISTORY_LIMIT)
      set({ history: next })
      persistHistory(next)
    }

    const refreshCollections = async (): Promise<void> => {
      const adapter = getAdapter()
      const [savedRequests, environments, history] = await Promise.all([
        adapter.listRequests(),
        adapter.listEnvironments(),
        adapter.listRequestHistory()
      ])
      const activeId = get().activeEnvironmentId
      const nextActive =
        activeId && environments.some((env) => env.id === activeId)
          ? activeId
          : (environments[0]?.id ?? null)
      set({ savedRequests, environments, activeEnvironmentId: nextActive, history })
    }

    const loadLocalApis = async (): Promise<void> => {
      try {
        const entries = await listLocalApis(getAdapter())
        set({ localApis: entries })
      } catch {
        set({ localApis: [] })
      }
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
          await Promise.all([refreshCollections(), loadLocalApis()])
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
          mockEnabled: false,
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
            mockEnabled: false,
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
          folder: current.folder ?? null,
          mock: current.mock ?? null,
          tests: current.tests,
          extracts: current.extracts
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
                folder: current.folder ?? null,
                mock: current.mock ?? null,
                tests: current.tests,
                extracts: current.extracts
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
            folder: current.folder ?? null,
            mock: current.mock ?? null,
            tests: current.tests,
            extracts: current.extracts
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

      setSessionVariable(key, value) {
        const trimmed = key.trim()
        if (trimmed.length === 0) return
        const existing = get().sessionVariables
        const next = existing.some((row) => row.key === trimmed)
          ? existing.map((row) => (row.key === trimmed ? { ...row, value, enabled: true } : row))
          : [...existing, { key: trimmed, value, enabled: true }]
        set({ sessionVariables: next })
      },

      async importEnvironment(input) {
        const name = input.name.trim().slice(0, 120) || 'Entorno importado'
        const persisted = input.variables
          .filter((variable) => !variable.secret && variable.key.trim().length > 0)
          .map((variable) => ({ ...variable, key: variable.key.trim(), enabled: true }))
        const secrets = input.variables
          .filter((variable) => variable.secret && variable.key.trim().length > 0)
          .map((variable) => ({ ...variable, key: variable.key.trim(), enabled: true }))
        try {
          const created = await getAdapter().createEnvironment({ name, variables: persisted })
          if (secrets.length > 0) {
            const existing = get().sessionVariables
            const secretKeys = new Set(secrets.map((row) => row.key))
            set({
              sessionVariables: [
                ...existing.filter((row) => !secretKeys.has(row.key)),
                ...secrets.map((row) => ({ key: row.key, value: row.value, enabled: true }))
              ]
            })
          }
          await refreshCollections()
          set({ activeEnvironmentId: created.id })
          return { ok: true, value: created }
        } catch (error) {
          return handleStorageError(error)
        }
      },

      async refreshLocalApis() {
        await loadLocalApis()
      },

      async useLocalEndpoint(apiId, endpointId) {
        try {
          const adapter = getAdapter()
          const api = await adapter.getApi(apiId)
          if (!api) return false
          const endpoint = api.endpoints.find((item) => item.id === endpointId)
          if (!endpoint) return false
          const template = buildLocalEndpointRequest(api, endpoint)
          const headers = Object.entries(template.headers).map(([key, value]) => ({
            key,
            value,
            enabled: true
          }))
          const hasBody = template.body !== undefined
          set({
            current: {
              ...createDefaultRequest(),
              id: '',
              name: `${api.name} · ${endpoint.name}`.slice(0, 120),
              method: template.method as RequestMethod,
              url: template.url,
              headers,
              body: hasBody
                ? { type: 'json', content: JSON.stringify(template.body, null, 2) }
                : { type: 'none', content: '' }
            },
            dirty: true,
            response: null,
            responseError: null,
            lastMissing: []
          })
          return true
        } catch {
          return false
        }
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
        const prepared = prepareRequest(
          state.current,
          variables,
          deps.origin ? { baseUrl: deps.origin } : {}
        )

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

        const mock = state.mockEnabled ? state.current.mock : null
        if (mock) {
          if (abortController === controller) abortController = null
          const contentType =
            mock.headers.find((header) => header.key.toLowerCase() === 'content-type')?.value ??
            null
          const mockResult: ExecutionResult = {
            status: mock.status,
            statusText: mock.statusText,
            responseOk: mock.status >= 200 && mock.status < 400,
            headers: mock.headers
              .filter((header) => header.key.trim().length > 0)
              .map((header) => ({ key: header.key, value: header.value })),
            headersRecord: Object.fromEntries(
              mock.headers
                .filter((header) => header.key.trim().length > 0)
                .map((header) => [header.key, header.value])
            ),
            bodyText: mock.body,
            bodyBytes: new TextEncoder().encode(mock.body).length,
            truncated: false,
            contentType,
            durationMs: 0,
            url: prepared.value.url,
            method: prepared.value.method,
            mock: true
          }
          const mockEntry: HistoryEntry = {
            id: nextHistoryId(),
            at: startedAt,
            name: requestSnapshot.name,
            method: mockResult.method,
            url: mockResult.url,
            status: mockResult.status,
            statusText: mockResult.statusText,
            durationMs: 0,
            ok: mockResult.responseOk,
            request: snapshotRequest(requestSnapshot)
          }
          set({ sending: false, response: mockResult, responseError: null })
          appendHistory(mockEntry)
          return
        }

        const localResult = isLocalApiCandidate(prepared.value.url, deps.origin)
          ? await resolveLocalApiCall(prepared.value, {
              adapter: getAdapter(),
              origin: deps.origin
            })
          : null
        if (localResult) {
          if (abortController === controller) abortController = null
          const localEntry: HistoryEntry = {
            id: nextHistoryId(),
            at: startedAt,
            name: requestSnapshot.name,
            method: requestSnapshot.method,
            url: localResult.url,
            status: localResult.status,
            statusText: localResult.statusText,
            durationMs: localResult.durationMs,
            ok: localResult.responseOk,
            local: true,
            request: snapshotRequest(requestSnapshot)
          }
          set({ sending: false, response: localResult, responseError: null })
          appendHistory(localEntry)
          return
        }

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
            ok: result.responseOk,
            request: snapshotRequest(requestSnapshot)
          }
          set({ sending: false, response: result, responseError: null })
          appendHistory(entry)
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
          error: outcome.error.kind === 'aborted' ? 'Cancelada' : outcome.error.message,
          request: snapshotRequest(requestSnapshot)
        }
        set({
          sending: false,
          response: null,
          responseError: {
            kind: outcome.error.kind,
            message: outcome.error.message
          }
        })
        appendHistory(entry)
      },

      cancel() {
        abortController?.abort()
      },

      clearHistory() {
        set({ history: [] })
        persistHistory([])
      },

      toggleHistoryFavorite(id) {
        const next = get().history.map((entry) =>
          entry.id === id ? { ...entry, favorite: !entry.favorite } : entry
        )
        set({ history: next })
        persistHistory(next)
      },

      replayHistory(id) {
        const entry = get().history.find((item) => item.id === id)
        if (!entry) return
        const request = entry.request
        if (request) {
          set({
            current: {
              ...createDefaultRequest(entry.name),
              ...JSON.parse(JSON.stringify(request)),
              id: '',
              name: entry.name.slice(0, 120),
              mock: null
            },
            dirty: true,
            mockEnabled: false,
            response: null,
            responseError: null,
            lastMissing: []
          })
          return
        }
        set({
          current: {
            ...createDefaultRequest(entry.name),
            id: '',
            name: entry.name.slice(0, 120),
            method: entry.method,
            url: entry.url
          },
          dirty: true,
          mockEnabled: false,
          response: null,
          responseError: null,
          lastMissing: []
        })
      },

      clearResponse() {
        set({ response: null, responseError: null, lastMissing: [] })
      },

      setMockEnabled(enabled) {
        set({ mockEnabled: enabled && Boolean(get().current.mock) })
      },

      saveMockFromResponse() {
        const state = get()
        if (!state.response) return false
        const response = state.response
        const mock: MockResponse = {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers.map((header) => ({
            key: header.key,
            value: header.value,
            enabled: true
          })),
          body: response.bodyText,
          savedAt: new Date().toISOString()
        }
        set({
          current: { ...state.current, mock },
          dirty: true
        })
        return true
      },

      clearMock() {
        const state = get()
        set({
          current: { ...state.current, mock: null },
          dirty: true,
          mockEnabled: false
        })
      },

      async runCollection(options = {}) {
        if (get().runnerRunning) return get().runnerReport
        const all = get().savedRequests
        const matchesFolder = (request: SavedRequest, folder: string | null | undefined) =>
          (request.folder ?? '').trim() === (folder ?? '').trim()
        let targets = all
        if (options.ids) {
          const ids = new Set(options.ids)
          targets = all.filter((request) => ids.has(request.id))
        } else if (options.folder !== undefined) {
          targets = all.filter((request) => matchesFolder(request, options.folder))
        }
        // Orden de creación para que las variables extraídas encadenen de forma predecible.
        targets = [...targets].sort((a, b) => {
          if (!a.createdAt || !b.createdAt) return 0
          return a.createdAt.localeCompare(b.createdAt)
        })
        if (targets.length === 0) return null

        const startedAt = new Date().toISOString()
        const scope = options.scope ?? ''
        const items: RunItemResult[] = []
        const commitReport = (finishedAt: string): RunnerReport => {
          const report: RunnerReport = {
            startedAt,
            finishedAt,
            scope,
            total: items.length,
            passed: items.filter((item) => item.ok).length,
            failed: items.filter((item) => !item.ok).length,
            items: items.map((item) => ({ ...item }))
          }
          set({ runnerReport: report })
          return report
        }
        set({
          runnerRunning: true,
          runnerReport: {
            startedAt,
            finishedAt: '',
            scope,
            total: targets.length,
            passed: 0,
            failed: 0,
            items: []
          }
        })

        for (const target of targets) {
          const state = get()
          const activeEnvironment =
            state.environments.find((env) => env.id === state.activeEnvironmentId) ?? null
          const sessionMap: Record<string, string> = {}
          for (const row of state.sessionVariables) {
            if (!row.enabled) continue
            const key = row.key.trim()
            if (key.length > 0) sessionMap[key] = row.value
          }
          const variables = buildVariables(activeEnvironment, sessionMap)
          const prepared = prepareRequest(
            target,
            variables,
            deps.origin ? { baseUrl: deps.origin } : {}
          )
          const started = Date.now()
          if (!prepared.ok) {
            const failedAssertions = evaluateAssertions(
              target.tests?.map((assertion) => ({ ...assertion, enabled: true })),
              { status: 0, bodyText: '', headers: {}, durationMs: 0 }
            ).map((result) => ({ ...result, passed: false, detail: prepared.error.message }))
            items.push({
              requestId: target.id,
              name: target.name,
              method: target.method,
              url: target.url,
              ok: false,
              status: null,
              durationMs: 0,
              error: prepared.error.message,
              assertions: failedAssertions,
              extracts: {}
            })
            commitReport(new Date().toISOString())
            continue
          }

          let response: RunnerResponse | null = null
          let responseOk = false
          let errorMessage: string | undefined
          if (target.mock) {
            const headersRecord = Object.fromEntries(
              target.mock.headers
                .filter((header) => header.key.trim().length > 0)
                .map((header) => [header.key, header.value])
            )
            response = {
              status: target.mock.status,
              bodyText: target.mock.body,
              headers: headersRecord,
              durationMs: 0
            }
            responseOk = target.mock.status >= 200 && target.mock.status < 400
          } else {
            const localResult = isLocalApiCandidate(prepared.value.url, deps.origin)
              ? await resolveLocalApiCall(prepared.value, {
                  adapter: getAdapter(),
                  origin: deps.origin
                })
              : null
            if (localResult) {
              response = {
                status: localResult.status,
                bodyText: localResult.bodyText,
                headers: localResult.headersRecord,
                durationMs: localResult.durationMs
              }
              responseOk = localResult.responseOk
            } else {
              const controller = new AbortController()
              const timer = setTimeout(() => controller.abort(), 15_000)
              try {
                const outcome = await executeRequest(prepared.value, {
                  fetchImpl: deps.fetchImpl,
                  signal: controller.signal,
                  now: deps.now
                })
                if (outcome.ok) {
                  const result = outcome.value
                  response = {
                    status: result.status,
                    bodyText: result.bodyText,
                    headers: result.headersRecord,
                    durationMs: result.durationMs
                  }
                  responseOk = result.responseOk
                } else {
                  errorMessage = outcome.error.message
                }
              } catch (error) {
                errorMessage = error instanceof Error ? error.message : 'Error de red'
              } finally {
                clearTimeout(timer)
              }
            }
          }

          const durationMs = response?.durationMs ?? Math.max(0, Date.now() - started)
          if (!response) {
            items.push({
              requestId: target.id,
              name: target.name,
              method: target.method,
              url: target.url,
              ok: false,
              status: null,
              durationMs,
              error: errorMessage ?? 'Error de red',
              assertions: evaluateAssertions(
                target.tests?.map((assertion) => ({ ...assertion, enabled: true })),
                { status: 0, bodyText: '', headers: {}, durationMs }
              ).map((result) => ({
                ...result,
                passed: false,
                detail: errorMessage ?? 'Error de red'
              })),
              extracts: {}
            })
            commitReport(new Date().toISOString())
            continue
          }

          const assertions = evaluateAssertions(target.tests, response)
          const extracts = extractVariables(target.extracts, response)
          for (const [name, value] of Object.entries(extracts)) {
            get().setSessionVariable(name, value)
          }
          items.push({
            requestId: target.id,
            name: target.name,
            method: prepared.value.method,
            url: prepared.value.url,
            ok: itemPassed(responseOk, assertions),
            status: response.status,
            durationMs,
            assertions,
            extracts
          })
          commitReport(new Date().toISOString())
        }

        set({ runnerRunning: false })
        return commitReport(new Date().toISOString())
      },

      clearRunnerReport() {
        if (get().runnerRunning) return
        set({ runnerReport: null })
      },

      async importRequests(requests) {
        const adapter = getAdapter()
        let imported = 0
        try {
          for (const request of requests) {
            await adapter.createRequest(request)
            imported += 1
          }
          await refreshCollections()
          return { ok: true, value: imported }
        } catch (error) {
          if (imported > 0) await refreshCollections()
          if (isStorageError(error)) {
            return { ok: false, code: error.code }
          }
          return { ok: false, code: 'unknown' }
        }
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
