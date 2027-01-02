import type { FlowStep, RunRequest, RunResult } from '@/domain/flows/types'
import type { RunLimits } from '@/domain/flows/limits'
import { DEFAULT_RUN_LIMITS, runFlow } from '@/domain/flows'
import type { DataValue, NodeDocument } from '@/domain/node/types'
import { getLocalAdapter } from '@/storage'
import type { LocalStorageAdapter } from '@/storage/local'
import { MemoryDataStore } from './data-store'

export interface LocalRunOptions {
  adapter?: LocalStorageAdapter
  /** Permite inyectar nodos ya cargados (tests o datos en memoria). */
  nodes?: Array<Pick<NodeDocument, 'id' | 'data'>>
  secrets?: Record<string, string>
  fetchImpl?: typeof fetch
  now?: () => Date
  newId?: () => string
  limits?: RunLimits
}

function defaultNewId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

async function loadLocalNodes(options: LocalRunOptions): Promise<Record<string, DataValue>> {
  if (options.nodes) {
    const map: Record<string, DataValue> = {}
    for (const node of options.nodes) map[node.id] = node.data
    return map
  }
  const adapter = options.adapter ?? getLocalAdapter()
  const summaries = await adapter.listNodes()
  const loaded = await Promise.all(summaries.map((summary) => adapter.getNode(summary.id)))
  const map: Record<string, DataValue> = {}
  for (const node of loaded) {
    if (node) map[node.id] = node.data
  }
  return map
}

/** DataStore sandbox local a partir de una copia de los nodos locales. */
export async function createLocalDataStore(
  options: LocalRunOptions = {}
): Promise<MemoryDataStore> {
  const nodes = await loadLocalNodes(options)
  return new MemoryDataStore(nodes, { newId: options.newId })
}

/**
 * Ejecuta los pasos de un endpoint en el runtime local (navegador), sobre una
 * copia en memoria de los nodos: los cambios nunca se persisten.
 */
export async function runEndpointLocal(
  endpoint: { steps: FlowStep[] },
  request: RunRequest,
  options: LocalRunOptions = {}
): Promise<RunResult> {
  const data = await createLocalDataStore(options)
  const fetchImpl =
    options.fetchImpl ??
    (typeof fetch === 'function'
      ? fetch.bind(globalThis)
      : async () => {
          throw new Error('fetch no está disponible')
        })
  return runFlow(endpoint.steps, {
    request,
    steps: {},
    data,
    secrets: options.secrets ?? {},
    fetch: fetchImpl as typeof fetch,
    now: options.now ?? (() => new Date()),
    newId: options.newId ?? defaultNewId,
    limits: options.limits ?? DEFAULT_RUN_LIMITS
  })
}
