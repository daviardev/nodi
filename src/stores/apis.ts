import { create } from 'zustand'
import type { LocalStorageAdapter } from '@/storage/local'
import {
  generateCrudEndpoints,
  parseApiDocument,
  slugifyResource,
  type ApiEndpoint,
  type ApiEndpointPatch,
  type ApiProject,
  type ApiProjectPatch,
  type EndpointRequestData,
  type NewApiEndpointInput,
  type NewApiProjectInput,
  type StoredApiProject
} from '@/domain/api'
import type { RunResult } from '@/domain/flows/types'
import { runEndpointRequestLocal } from '@/runtime/api-local'
import { getLocalAdapter, isStorageError, type NodeSummary, type StorageErrorCode } from '@/storage'

export type ApisErrorCode = StorageErrorCode | 'unknown'

export type ApisResult<T> =
  { ok: true; value: T } | { ok: false; code: ApisErrorCode; message: string }

export interface ApiTestRun {
  at: string
  request: EndpointRequestData
  result: RunResult
}

export interface ApisState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  loadError: string | null
  apis: ApiProject[]
  endpointsByApi: Record<string, ApiEndpoint[]>
  nodes: NodeSummary[]
  currentStatus: 'idle' | 'loading' | 'ready' | 'not_found' | 'error'
  currentApi: StoredApiProject | null
  currentEndpointId: string | null
  testHistory: Record<string, ApiTestRun[]>

  init: () => Promise<void>
  refreshList: () => Promise<void>
  loadApi: (id: string) => Promise<void>
  setCurrentEndpoint: (endpointId: string | null) => void

  createApi: (input: NewApiProjectInput) => Promise<ApisResult<StoredApiProject>>
  updateApi: (id: string, patch: ApiProjectPatch) => Promise<ApisResult<StoredApiProject>>
  deleteApi: (id: string) => Promise<ApisResult<void>>
  duplicateApi: (id: string) => Promise<ApisResult<StoredApiProject>>
  importApi: (text: string) => Promise<ApisResult<StoredApiProject>>
  generateCrud: (
    nodeId: string,
    overrides?: { name?: string; slug?: string }
  ) => Promise<ApisResult<StoredApiProject>>

  createEndpoint: (apiId: string, input: NewApiEndpointInput) => Promise<ApisResult<ApiEndpoint>>
  updateEndpoint: (id: string, patch: ApiEndpointPatch) => Promise<ApisResult<ApiEndpoint>>
  deleteEndpoint: (id: string) => Promise<ApisResult<void>>
  duplicateEndpoint: (apiId: string, id: string) => Promise<ApisResult<ApiEndpoint>>

  testEndpoint: (endpoint: ApiEndpoint, request: EndpointRequestData) => Promise<RunResult>
}

export interface ApisStoreDeps {
  adapter?: LocalStorageAdapter
}

const SLUG_MAX = 40

export function makeUniqueApiSlug(desired: string, taken: string[]): string {
  const normalized = slugifyResource(desired).slice(0, SLUG_MAX).replace(/-+$/g, '')
  let base = normalized.length >= 3 ? normalized : `${normalized || 'api'}-api`.slice(0, SLUG_MAX)
  if (base.length < 3) base = 'api'
  const used = new Set(taken)
  if (!used.has(base)) return base
  let counter = 2
  while (counter < 1000) {
    const suffix = `-${counter}`
    const candidate = `${base.slice(0, SLUG_MAX - suffix.length).replace(/-+$/g, '')}${suffix}`
    if (!used.has(candidate)) return candidate
    counter += 1
  }
  return base
}

function toResult<T>(value: T): ApisResult<T> {
  return { ok: true, value }
}

function fromError<T>(error: unknown): ApisResult<T> {
  if (isStorageError(error)) {
    return { ok: false, code: error.code, message: error.message }
  }
  return {
    ok: false,
    code: 'unknown',
    message: error instanceof Error ? error.message : 'Error inesperado.'
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/**
 * Store del constructor de APIs (F7, modo local). APIs y endpoints viven en
 * `nodi:v1`; las pruebas se ejecutan sobre una copia sandbox de los nodos.
 */
export function createApisStore(deps: ApisStoreDeps = {}) {
  const getAdapter = (): LocalStorageAdapter => deps.adapter ?? getLocalAdapter()

  return create<ApisState>()((set, get) => {
    const refreshList = async (): Promise<void> => {
      const adapter = getAdapter()
      const [apis, nodes] = await Promise.all([adapter.listApis(), adapter.listNodes()])
      const endpointLists = await Promise.all(apis.map((api) => adapter.listEndpoints(api.id)))
      const endpointsByApi: Record<string, ApiEndpoint[]> = {}
      apis.forEach((api, index) => {
        endpointsByApi[api.id] = endpointLists[index] ?? []
      })
      set({ apis, nodes, endpointsByApi })
    }

    const refreshCurrent = async (apiId: string): Promise<StoredApiProject | null> => {
      const current = await getAdapter().getApi(apiId)
      const selected = get().currentEndpointId
      const nextSelected =
        current && selected && current.endpoints.some((item) => item.id === selected)
          ? selected
          : (current?.endpoints[0]?.id ?? null)
      set({ currentApi: current, currentEndpointId: nextSelected })
      return current
    }

    return {
      status: 'idle',
      loadError: null,
      apis: [],
      endpointsByApi: {},
      nodes: [],
      currentStatus: 'idle',
      currentApi: null,
      currentEndpointId: null,
      testHistory: {},

      async init() {
        if (get().status === 'loading' || get().status === 'ready') return
        set({ status: 'loading', loadError: null })
        try {
          await refreshList()
          set({ status: 'ready' })
        } catch (error) {
          set({
            status: 'error',
            loadError: isStorageError(error) ? error.message : 'No se pudieron cargar las APIs.'
          })
        }
      },

      async refreshList() {
        await refreshList()
      },

      async loadApi(id) {
        set({ currentStatus: 'loading', currentApi: null, currentEndpointId: null })
        try {
          const [api, nodes] = await Promise.all([
            getAdapter().getApi(id),
            getAdapter().listNodes()
          ])
          if (!api) {
            set({ currentStatus: 'not_found', currentApi: null, currentEndpointId: null, nodes })
            return
          }
          set({
            currentStatus: 'ready',
            currentApi: api,
            currentEndpointId: api.endpoints[0]?.id ?? null,
            nodes
          })
        } catch {
          set({ currentStatus: 'error' })
        }
      },

      setCurrentEndpoint(endpointId) {
        set({ currentEndpointId: endpointId })
      },

      async createApi(input) {
        try {
          const api = await getAdapter().createApi(input)
          await refreshList()
          return toResult(api)
        } catch (error) {
          return fromError(error)
        }
      },

      async updateApi(id, patch) {
        try {
          const api = await getAdapter().updateApi(id, patch)
          if (get().currentApi?.id === id) set({ currentApi: api })
          await refreshList()
          return toResult(api)
        } catch (error) {
          return fromError(error)
        }
      },

      async deleteApi(id) {
        try {
          await getAdapter().deleteApi(id)
          if (get().currentApi?.id === id) {
            set({ currentApi: null, currentEndpointId: null, currentStatus: 'idle' })
          }
          await refreshList()
          return toResult(undefined)
        } catch (error) {
          return fromError(error)
        }
      },

      async duplicateApi(id) {
        try {
          const adapter = getAdapter()
          const source = await adapter.getApi(id)
          if (!source) {
            return { ok: false, code: 'node_not_found', message: 'La API no existe.' }
          }
          const taken = get().apis.map((item) => item.slug)
          const slug = makeUniqueApiSlug(`${source.slug}-copia`, taken)
          const created = await adapter.createApi({
            name: `${source.name} (copia)`.slice(0, 80),
            slug,
            description: source.description,
            corsOrigins: source.corsOrigins,
            rateLimitPerMin: source.rateLimitPerMin
          })
          try {
            for (const endpoint of source.endpoints) {
              await adapter.createEndpoint(created.id, {
                name: endpoint.name,
                method: endpoint.method,
                path: endpoint.path,
                input: clone(endpoint.input),
                steps: clone(endpoint.steps),
                response: clone(endpoint.response),
                published: false
              })
            }
          } catch (error) {
            await adapter.deleteApi(created.id).catch(() => undefined)
            throw error
          }
          await refreshList()
          const complete = await adapter.getApi(created.id)
          return toResult(complete ?? created)
        } catch (error) {
          return fromError(error)
        }
      },

      async importApi(text) {
        const parsed = parseApiDocument(text)
        if (!parsed.ok) {
          return { ok: false, code: 'invalid_input', message: parsed.error }
        }
        try {
          const adapter = getAdapter()
          const taken = get().apis.map((item) => item.slug)
          const slug = makeUniqueApiSlug(parsed.value.api.slug, taken)
          const created = await adapter.createApi({
            name: parsed.value.api.name,
            slug,
            description: parsed.value.api.description,
            corsOrigins: parsed.value.api.corsOrigins,
            rateLimitPerMin: parsed.value.api.rateLimitPerMin
          })
          try {
            for (const endpoint of parsed.value.endpoints) {
              await adapter.createEndpoint(created.id, {
                name: endpoint.name,
                method: endpoint.method,
                path: endpoint.path,
                input: clone(endpoint.input),
                steps: clone(endpoint.steps),
                response: clone(endpoint.response),
                published: false
              })
            }
          } catch (error) {
            await adapter.deleteApi(created.id).catch(() => undefined)
            throw error
          }
          await refreshList()
          const complete = await adapter.getApi(created.id)
          return toResult(complete ?? created)
        } catch (error) {
          return fromError(error)
        }
      },

      async generateCrud(nodeId, overrides = {}) {
        try {
          const adapter = getAdapter()
          const node = await adapter.getNode(nodeId)
          if (!node) {
            return { ok: false, code: 'node_not_found', message: 'El nodo no existe.' }
          }
          const draft = generateCrudEndpoints(node)
          const taken = (await adapter.listApis()).map((item) => item.slug)
          const name = (overrides.name?.trim() || draft.suggestedName).slice(0, 80)
          const slug = makeUniqueApiSlug(overrides.slug?.trim() || draft.suggestedSlug, taken)
          const created = await adapter.createApi({
            name,
            slug,
            description: `CRUD generado desde el nodo «${node.name}».`
          })
          try {
            for (const endpoint of draft.endpoints) {
              await adapter.createEndpoint(created.id, endpoint)
            }
          } catch (error) {
            await adapter.deleteApi(created.id).catch(() => undefined)
            throw error
          }
          await refreshList()
          const complete = await adapter.getApi(created.id)
          return toResult(complete ?? created)
        } catch (error) {
          return fromError(error)
        }
      },

      async createEndpoint(apiId, input) {
        try {
          const endpoint = await getAdapter().createEndpoint(apiId, input)
          if (get().currentApi?.id === apiId) await refreshCurrent(apiId)
          await refreshList()
          return toResult(endpoint)
        } catch (error) {
          return fromError(error)
        }
      },

      async updateEndpoint(id, patch) {
        try {
          const endpoint = await getAdapter().updateEndpoint(id, patch)
          if (get().currentApi?.id === endpoint.apiId) await refreshCurrent(endpoint.apiId)
          await refreshList()
          return toResult(endpoint)
        } catch (error) {
          return fromError(error)
        }
      },

      async deleteEndpoint(id) {
        try {
          const endpoint = await getAdapter().getEndpoint(id)
          await getAdapter().deleteEndpoint(id)
          if (endpoint && get().currentApi?.id === endpoint.apiId) {
            await refreshCurrent(endpoint.apiId)
          }
          await refreshList()
          return toResult(undefined)
        } catch (error) {
          return fromError(error)
        }
      },

      async duplicateEndpoint(apiId, id) {
        try {
          const adapter = getAdapter()
          const api = await adapter.getApi(apiId)
          const source = api?.endpoints.find((item) => item.id === id)
          if (!api || !source) {
            return { ok: false, code: 'node_not_found', message: 'El endpoint no existe.' }
          }
          let path = source.path === '/' ? '/copia' : `${source.path}/copia`
          let suffix = 2
          while (
            api.endpoints.some((item) => item.method === source.method && item.path === path)
          ) {
            path = source.path === '/' ? `/copia-${suffix}` : `${source.path}/copia-${suffix}`
            suffix += 1
          }
          const created = await adapter.createEndpoint(apiId, {
            name: `${source.name} (copia)`.slice(0, 120),
            method: source.method,
            path,
            input: clone(source.input),
            steps: clone(source.steps),
            response: clone(source.response),
            published: false
          })
          await refreshCurrent(apiId)
          await refreshList()
          return toResult(created)
        } catch (error) {
          return fromError(error)
        }
      },

      async testEndpoint(endpoint, request) {
        const adapter = getAdapter()
        const started = Date.now()
        const result = await runEndpointRequestLocal(endpoint, request, { adapter })
        const durationMs = Math.max(0, Date.now() - started)
        const entry: ApiTestRun = {
          at: new Date().toISOString(),
          request: clone(request),
          result
        }
        set((state) => ({
          testHistory: {
            ...state.testHistory,
            [endpoint.id]: [entry, ...(state.testHistory[endpoint.id] ?? [])].slice(0, 5)
          }
        }))
        try {
          await adapter.recordEndpointRun(endpoint.id, {
            at: entry.at,
            status: result.status,
            durationMs
          })
          await refreshList()
          if (get().currentApi?.id === endpoint.apiId) await refreshCurrent(endpoint.apiId)
        } catch {
          /* el registro de última ejecución es best-effort */
        }
        return result
      }
    }
  })
}

export const useApisStore = createApisStore()

/** Utilidad para tests y para reiniciar el store tras borrar/restaurar datos locales. */
export function resetApisStore(): void {
  useApisStore.setState({
    status: 'idle',
    loadError: null,
    apis: [],
    endpointsByApi: {},
    nodes: [],
    currentStatus: 'idle',
    currentApi: null,
    currentEndpointId: null,
    testHistory: {}
  })
}
