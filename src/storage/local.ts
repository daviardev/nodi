import { z } from 'zod'
import {
  formatIdSchema,
  nodeDocumentSchema,
  nodeNameSchema,
  nodeVersionSchema
} from '@/domain/node/schema'
import { validateTree } from '@/domain/node/tree-ops'
import { customTemplateSchema } from '@/domain/node/templates-schema'
import type { CustomTemplate } from '@/domain/node/templates'
import type { DataValue, FormatId, NodeDocument, NodeVersion } from '@/domain/node/types'
import { deepCloneValue } from '@/domain/node/value'
import { createDefaultEnvironment, createDefaultRequest } from '@/domain/request/types'
import {
  environmentSchema,
  savedRequestSchema,
  storedHistoryEntrySchema
} from '@/domain/request/schema'
import type {
  Environment,
  EnvironmentPatch,
  StoredHistoryEntry,
  NewEnvironmentInput,
  NewSavedRequestInput,
  SavedRequest,
  SavedRequestPatch
} from '@/domain/request/types'
import { validateFlow } from '@/domain/flows/validate'
import { collectNodeIdsFromSteps, remapNodeIdsInSteps } from '@/domain/api/references'
import type { FlowStep } from '@/domain/flows/types'
import {
  apiEndpointSchema,
  storedApiProjectSchema,
  type StoredApiProject
} from '@/domain/api/schema'
import { normalizedApiPath } from './api-helpers'
import {
  PROJECT_BUNDLE_KIND,
  PROJECT_BUNDLE_VERSION,
  projectBundleSchema,
  type ProjectImportSummary,
  type ProjectSelection
} from './project-bundle-schema'
import type {
  ApiEndpoint,
  EndpointLastRun,
  ResponseConfig,
  ApiEndpointPatch,
  ApiProject,
  ApiProjectPatch,
  NewApiEndpointInput,
  NewApiProjectInput
} from '@/domain/api/types'
import {
  LOCAL_STORAGE_KEY,
  StorageError,
  type NewNodeInput,
  type NodePatch,
  type NodeSummary,
  type StorageAdapter,
  type StorageUsage
} from './adapter'
import { LOCAL_STORAGE_LIMIT_BYTES, isQuotaExceededError, utf8ByteLength } from './quota'
import {
  BACKUP_REMINDER_THRESHOLD,
  DEFAULT_WORKSPACE_SETTINGS,
  type BackupStatus,
  type ClearDataScope,
  type LocalDataSummary,
  type LocalStorageBreakdown,
  type WorkspaceSettings
} from './settings'
import { parseWorkspaceSettings, workspaceSettingsSchema } from './settings-schema'

export { LOCAL_STORAGE_KEY }
export const CURRENT_LOCAL_VERSION = 1
export const NODE_VERSION_LIMIT = 20

/** Estado persistido en `nodi:v1` (AGENTS.md §7.4). */
export interface LocalState {
  version: 1
  nodes: NodeDocument[]
  requests: SavedRequest[]
  environments: Environment[]
  apis: StoredApiProject[]
  templates: CustomTemplate[]
  versions: NodeVersion[]
  requestHistory: StoredHistoryEntry[]
  settings: Record<string, unknown>
  lastBackupAt?: string | null
  changesSinceBackup?: number
  backupReminderDismissedAt?: number | null
}

/** Datos para guardar un nodo como plantilla personalizada local. */
export interface NewCustomTemplateInput {
  name: string
  description?: string
  format: FormatId
  data: DataValue
}

export interface CustomTemplatePatch {
  name?: string
  description?: string
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface CorruptBackup {
  raw: string
  message: string
}

export type MigrateResult =
  | { ok: true; state: LocalState; migrated: boolean }
  | { ok: false; code: 'corrupt_state' | 'unsupported_version'; message: string }

const stateSchema: z.ZodType<LocalState> = z.object({
  version: z.literal(1),
  nodes: z.array(nodeDocumentSchema),
  requests: z.array(savedRequestSchema).default([]),
  environments: z.array(environmentSchema).default([]),
  apis: z.array(storedApiProjectSchema).default([]),
  templates: z.array(customTemplateSchema).default([]),
  versions: z.array(nodeVersionSchema).default([]),
  requestHistory: z.array(storedHistoryEntrySchema).default([]),
  settings: z.record(z.string(), z.unknown()).default({}),
  lastBackupAt: z.string().nullable().default(null),
  changesSinceBackup: z.number().int().nonnegative().default(0),
  backupReminderDismissedAt: z.number().int().nonnegative().nullable().default(null)
})

export function createEmptyLocalState(): LocalState {
  return {
    version: CURRENT_LOCAL_VERSION,
    nodes: [],
    requests: [],
    environments: [],
    apis: [],
    templates: [],
    versions: [],
    requestHistory: [],
    settings: {},
    lastBackupAt: null,
    changesSinceBackup: 0,
    backupReminderDismissedAt: null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Migra y valida el estado local. Acepta la versión 1 y estados legacy sin
 * versión (o versión 0) con un arreglo `nodes`. Cualquier otra cosa es corrupta
 * o de una versión futura no soportada; nunca se lanza una excepción.
 */
export function migrateLocalState(raw: unknown): MigrateResult {
  if (!isRecord(raw)) {
    return { ok: false, code: 'corrupt_state', message: 'El estado local no es un objeto válido.' }
  }

  const rawVersion = raw.version
  let migrated = false
  let candidate: Record<string, unknown>

  if (rawVersion === 1) {
    candidate = raw
  } else if (rawVersion === undefined || rawVersion === 0) {
    if (!Array.isArray(raw.nodes)) {
      return {
        ok: false,
        code: 'corrupt_state',
        message: 'El estado local no contiene una lista de nodos válida.'
      }
    }
    candidate = { ...raw, version: 1 }
    migrated = true
  } else if (typeof rawVersion === 'number' && rawVersion > 1) {
    return {
      ok: false,
      code: 'unsupported_version',
      message: `La versión del estado local (${rawVersion}) es más nueva que esta app (${CURRENT_LOCAL_VERSION}).`
    }
  } else {
    return {
      ok: false,
      code: 'corrupt_state',
      message: 'La versión del estado local no es válida.'
    }
  }

  const parsed = stateSchema.safeParse(candidate)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const where = first?.path.length ? ` en ${first.path.join('.')}` : ''
    return {
      ok: false,
      code: 'corrupt_state',
      message: `El estado local está corrupto${where}: ${first?.message ?? 'formato inesperado'}.`
    }
  }

  return { ok: true, state: parsed.data, migrated }
}

export function parseLocalState(text: string): MigrateResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return {
      ok: false,
      code: 'corrupt_state',
      message: 'El estado local guardado no es un JSON válido.'
    }
  }
  return migrateLocalState(raw)
}

export interface LocalStorageAdapterOptions {
  storage?: StorageLike
  key?: string
  limitBytes?: number
  now?: () => Date
  newId?: () => string
}

function defaultStorage(): StorageLike {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage
    }
  } catch {
    /* acceso bloqueado por privacidad o entorno sin DOM */
  }
  throw new StorageError('storage_unavailable', 'El almacenamiento local no está disponible.')
}

function blankDataForFormat(format: FormatId): DataValue {
  return format === 'csv' ? [] : {}
}

function cloneNode(node: NodeDocument): NodeDocument {
  return { ...node, data: deepCloneValue(node.data) }
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function definedPatch<T extends object>(patch: T): Partial<T> {
  const entries = Object.entries(patch).filter(([, value]) => value !== undefined)
  return Object.fromEntries(entries) as Partial<T>
}

function withoutSecretVariables(variables: Environment['variables']): Environment['variables'] {
  // Los secretos locales de prueba solo viven en memoria de sesión.
  return variables.filter((variable) => variable.secret !== true)
}

function defaultResponseStep(): FlowStep {
  return {
    id: 'respuesta',
    name: 'Responder',
    type: 'response',
    config: { status: 200, headers: {}, body: null, format: 'json' }
  }
}

function defaultResponseConfig(): ResponseConfig {
  return { status: 200, headers: {}, body: null, format: 'json' }
}

function projectFromStored(stored: StoredApiProject): ApiProject {
  return cloneJson({
    id: stored.id,
    name: stored.name,
    slug: stored.slug,
    description: stored.description,
    corsOrigins: stored.corsOrigins,
    rateLimitPerMin: stored.rateLimitPerMin,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt
  })
}

/**
 * Persistencia del invitado sobre `localStorage` en una única clave `nodi:v1`.
 * - Límite duro de 5 MB (bytes UTF-8 del JSON serializado).
 * - Ante cuota excedida nunca deja escrituras a medias ni muta el estado en memoria.
 * - Ante JSON corrupto arranca con estado vacío y conserva el texto original
 *   para ofrecer un backup descargable sin sobrescribirlo automáticamente.
 */
export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local' as const
  readonly key: string
  readonly limitBytes: number

  private readonly storageOption: StorageLike | undefined
  private readonly now: () => Date
  private readonly newId: () => string
  private state: LocalState
  private loaded = false
  private corrupt: CorruptBackup | null = null

  constructor(options: LocalStorageAdapterOptions = {}) {
    this.storageOption = options.storage
    this.key = options.key ?? LOCAL_STORAGE_KEY
    this.limitBytes = options.limitBytes ?? LOCAL_STORAGE_LIMIT_BYTES
    this.now = options.now ?? (() => new Date())
    this.newId = options.newId ?? (() => crypto.randomUUID())
    this.state = createEmptyLocalState()
  }

  private get storage(): StorageLike {
    return this.storageOption ?? defaultStorage()
  }

  private ensureLoaded(): void {
    if (this.loaded) return

    let raw: string | null
    try {
      raw = this.storage.getItem(this.key)
    } catch {
      throw new StorageError('storage_unavailable', 'No se pudo leer el almacenamiento local.')
    }

    if (raw === null) {
      this.state = createEmptyLocalState()
      this.loaded = true
      return
    }

    const result = parseLocalState(raw)
    if (!result.ok) {
      this.corrupt = { raw, message: result.message }
      this.state = createEmptyLocalState()
      this.loaded = true
      return
    }

    this.state = result.state
    this.loaded = true
  }

  /** Texto original recuperable cuando `nodi:v1` estaba corrupto o era incompatible. */
  getCorruptBackup(): CorruptBackup | null {
    this.ensureLoaded()
    return this.corrupt ? { ...this.corrupt } : null
  }

  /** Descarta el backup en memoria (p. ej. tras descargarlo o aceptar empezar de cero). */
  dismissCorruptBackup(): void {
    this.corrupt = null
  }

  private serialize(state: LocalState): string {
    return JSON.stringify(state)
  }

  private commit(next: LocalState, options: { trackChange?: boolean } = {}): void {
    const dataChanged =
      next.nodes !== this.state.nodes ||
      next.requests !== this.state.requests ||
      next.environments !== this.state.environments ||
      next.apis !== this.state.apis ||
      next.templates !== this.state.templates ||
      next.versions !== this.state.versions
    const effective: LocalState =
      dataChanged && options.trackChange !== false
        ? {
            ...next,
            changesSinceBackup: (this.state.changesSinceBackup ?? 0) + 1
          }
        : next
    const serialized = this.serialize(effective)
    const bytes = utf8ByteLength(serialized)
    if (bytes > this.limitBytes) {
      throw new StorageError(
        'quota_exceeded',
        `El almacenamiento local supera el límite de ${this.limitBytes} bytes.`
      )
    }

    try {
      this.storage.setItem(this.key, serialized)
    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new StorageError(
          'quota_exceeded',
          'El navegador no tiene espacio para guardar más datos locales.'
        )
      }
      throw new StorageError(
        'storage_unavailable',
        'No se pudo guardar en el almacenamiento local.'
      )
    }

    this.state = effective
  }

  private validateName(name: string): string {
    const parsed = nodeNameSchema.safeParse(name)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'Nombre no válido.'
      )
    }
    return parsed.data
  }

  private validateFormat(format: string): FormatId {
    const parsed = formatIdSchema.safeParse(format)
    if (!parsed.success) {
      throw new StorageError('invalid_input', `Formato no válido: ${format}.`)
    }
    return parsed.data
  }

  private validateData(data: unknown): DataValue {
    const validated = validateTree(data)
    if (!validated.ok) {
      throw new StorageError('invalid_input', validated.error.message)
    }
    return validated.value
  }

  async listNodes(): Promise<NodeSummary[]> {
    this.ensureLoaded()
    return this.state.nodes
      .map((node) => ({
        id: node.id,
        name: node.name,
        format: node.format,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt
      }))
      .sort((a, b) => {
        if (a.updatedAt === b.updatedAt) return b.createdAt.localeCompare(a.createdAt)
        return b.updatedAt.localeCompare(a.updatedAt)
      })
  }

  async getNode(id: string): Promise<NodeDocument | null> {
    this.ensureLoaded()
    const node = this.state.nodes.find((item) => item.id === id)
    return node ? cloneNode(node) : null
  }

  async createNode(input: NewNodeInput): Promise<NodeDocument> {
    this.ensureLoaded()
    const name = this.validateName(input.name)
    const format = this.validateFormat(input.format)
    const data = this.validateData(
      input.data === undefined ? blankDataForFormat(format) : input.data
    )
    const timestamp = this.now().toISOString()
    const node: NodeDocument = {
      id: this.newId(),
      name,
      format,
      data,
      createdAt: timestamp,
      updatedAt: timestamp
    }

    this.commit({ ...this.state, nodes: [...this.state.nodes, node] })
    return cloneNode(node)
  }

  async updateNode(
    id: string,
    patch: NodePatch,
    opts?: { baseUpdatedAt?: string }
  ): Promise<NodeDocument> {
    this.ensureLoaded()
    const index = this.state.nodes.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new StorageError('node_not_found', 'El nodo no existe.')
    }
    const current = this.state.nodes[index] as NodeDocument
    if (opts?.baseUpdatedAt !== undefined && opts.baseUpdatedAt !== current.updatedAt) {
      throw new StorageError(
        'conflict',
        'El nodo cambió desde la última lectura. Recarga antes de sobrescribir.'
      )
    }

    const next: NodeDocument = {
      ...cloneNode(current),
      updatedAt: this.now().toISOString()
    }
    if (patch.name !== undefined) next.name = this.validateName(patch.name)
    if (patch.format !== undefined) next.format = this.validateFormat(patch.format)
    if (patch.data !== undefined) next.data = this.validateData(patch.data)

    const nodes = [...this.state.nodes]
    nodes[index] = next
    this.commit({ ...this.state, nodes })
    return cloneNode(next)
  }

  async deleteNode(id: string): Promise<void> {
    this.ensureLoaded()
    const exists = this.state.nodes.some((item) => item.id === id)
    if (!exists) {
      throw new StorageError('node_not_found', 'El nodo no existe.')
    }
    this.commit({
      ...this.state,
      nodes: this.state.nodes.filter((item) => item.id !== id),
      versions: this.state.versions.filter((item) => item.nodeId !== id)
    })
  }

  private pushNodeVersion(
    versions: NodeVersion[],
    node: Pick<NodeDocument, 'id' | 'name' | 'format' | 'data'>,
    label?: string
  ): NodeVersion[] {
    const version: NodeVersion = {
      id: this.newId(),
      nodeId: node.id,
      name: node.name,
      format: node.format,
      data: deepCloneValue(node.data),
      ...(label && label.trim().length > 0 ? { label: label.trim().slice(0, 80) } : {}),
      createdAt: this.now().toISOString()
    }
    const forNode = versions.filter((item) => item.nodeId === node.id)
    const others = versions.filter((item) => item.nodeId !== node.id)
    const nextForNode = [...forNode, version].slice(-NODE_VERSION_LIMIT)
    return [...others, ...nextForNode]
  }

  async listNodeVersions(nodeId: string): Promise<NodeVersion[]> {
    this.ensureLoaded()
    return this.state.versions
      .filter((item) => item.nodeId === nodeId)
      .map((item) => cloneJson(item))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
  }

  /** Guarda una versión manual del estado actual del nodo (máx. 20 por nodo). */
  async createNodeVersion(nodeId: string, label?: string): Promise<NodeVersion> {
    this.ensureLoaded()
    const node = this.state.nodes.find((item) => item.id === nodeId)
    if (!node) throw new StorageError('node_not_found', 'El nodo no existe.')
    const versions = this.pushNodeVersion(this.state.versions, node, label)
    const latest = versions.filter((item) => item.nodeId === nodeId).at(-1)
    if (!latest) throw new StorageError('invalid_input', 'No se pudo guardar la versión.')
    this.commit({ ...this.state, versions })
    return cloneJson(latest)
  }

  /** Restaura una versión; guarda antes una copia de seguridad del estado actual. */
  async restoreNodeVersion(versionId: string): Promise<NodeDocument> {
    this.ensureLoaded()
    const version = this.state.versions.find((item) => item.id === versionId)
    if (!version) throw new StorageError('node_not_found', 'La versión no existe.')
    const index = this.state.nodes.findIndex((item) => item.id === version.nodeId)
    if (index === -1) throw new StorageError('node_not_found', 'El nodo no existe.')
    const current = this.state.nodes[index] as NodeDocument
    const timestamp = this.now().toISOString()
    const restored: NodeDocument = {
      ...cloneNode(current),
      name: this.validateName(version.name),
      format: this.validateFormat(version.format),
      data: this.validateData(version.data),
      updatedAt: timestamp
    }
    const nodes = [...this.state.nodes]
    nodes[index] = restored
    const versions = this.pushNodeVersion(this.state.versions, current)
    this.commit({ ...this.state, nodes, versions })
    return cloneNode(restored)
  }

  async deleteNodeVersion(versionId: string): Promise<void> {
    this.ensureLoaded()
    if (!this.state.versions.some((item) => item.id === versionId)) {
      throw new StorageError('node_not_found', 'La versión no existe.')
    }
    this.commit({
      ...this.state,
      versions: this.state.versions.filter((item) => item.id !== versionId)
    })
  }

  async listRequests(): Promise<SavedRequest[]> {
    this.ensureLoaded()
    return this.state.requests
      .map((request) => cloneJson(request))
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  }

  async getRequest(id: string): Promise<SavedRequest | null> {
    this.ensureLoaded()
    const request = this.state.requests.find((item) => item.id === id)
    return request ? cloneJson(request) : null
  }

  async createRequest(input: NewSavedRequestInput): Promise<SavedRequest> {
    this.ensureLoaded()
    const timestamp = this.now().toISOString()
    const defaults = createDefaultRequest()
    const candidate: SavedRequest = {
      ...defaults,
      method: input.method ?? defaults.method,
      url: input.url ?? '',
      params: input.params ?? [],
      headers: input.headers ?? [],
      body: input.body ?? defaults.body,
      auth: input.auth ?? defaults.auth,
      folder: input.folder ?? null,
      mock: input.mock ?? null,
      ...(input.tests ? { tests: input.tests } : {}),
      ...(input.extracts ? { extracts: input.extracts } : {}),
      id: this.newId(),
      name: input.name.trim(),
      createdAt: timestamp,
      updatedAt: timestamp
    }
    const parsed = savedRequestSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La petición no es válida.'
      )
    }
    const request = parsed.data
    this.commit({ ...this.state, requests: [...this.state.requests, request] })
    return cloneJson(request)
  }

  async updateRequest(id: string, patch: SavedRequestPatch): Promise<SavedRequest> {
    this.ensureLoaded()
    const index = this.state.requests.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new StorageError('node_not_found', 'La petición no existe.')
    }
    const current = this.state.requests[index] as SavedRequest
    const cleanPatch = definedPatch(patch)
    const candidate: SavedRequest = {
      ...cloneJson(current),
      ...cleanPatch,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: this.now().toISOString()
    }
    if (typeof candidate.name === 'string') candidate.name = candidate.name.trim()
    const parsed = savedRequestSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La petición no es válida.'
      )
    }
    const requests = [...this.state.requests]
    requests[index] = parsed.data
    this.commit({ ...this.state, requests })
    return cloneJson(parsed.data)
  }

  async deleteRequest(id: string): Promise<void> {
    this.ensureLoaded()
    if (!this.state.requests.some((item) => item.id === id)) {
      throw new StorageError('node_not_found', 'La petición no existe.')
    }
    this.commit({
      ...this.state,
      requests: this.state.requests.filter((item) => item.id !== id)
    })
  }

  async listRequestHistory(): Promise<StoredHistoryEntry[]> {
    this.ensureLoaded()
    return this.state.requestHistory.map((entry) => cloneJson(entry))
  }

  async saveRequestHistory(entries: StoredHistoryEntry[]): Promise<void> {
    this.ensureLoaded()
    const parsed = entries.slice(0, 20).map((entry) => {
      const result = storedHistoryEntrySchema.safeParse(entry)
      if (!result.success) {
        throw new StorageError('invalid_input', 'El historial no es válido.')
      }
      return result.data
    })
    this.commit({ ...this.state, requestHistory: parsed })
  }

  async listEnvironments(): Promise<Environment[]> {
    this.ensureLoaded()
    return this.state.environments
      .map((environment) => cloneJson(environment))
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  }

  async createEnvironment(input: NewEnvironmentInput): Promise<Environment> {
    this.ensureLoaded()
    const timestamp = this.now().toISOString()
    const candidate: Environment = {
      ...createDefaultEnvironment(),
      id: this.newId(),
      name: input.name.trim(),
      variables: withoutSecretVariables(input.variables ?? []),
      createdAt: timestamp,
      updatedAt: timestamp
    }
    const parsed = environmentSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'El entorno no es válido.'
      )
    }
    const environment = parsed.data
    this.commit({
      ...this.state,
      environments: [...this.state.environments, environment]
    })
    return cloneJson(environment)
  }

  async updateEnvironment(id: string, patch: EnvironmentPatch): Promise<Environment> {
    this.ensureLoaded()
    const index = this.state.environments.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new StorageError('node_not_found', 'El entorno no existe.')
    }
    const current = this.state.environments[index] as Environment
    const cleanPatch = definedPatch(patch)
    const candidate: Environment = {
      ...cloneJson(current),
      ...cleanPatch,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: this.now().toISOString()
    }
    if (typeof candidate.name === 'string') candidate.name = candidate.name.trim()
    if (cleanPatch.variables !== undefined) {
      candidate.variables = withoutSecretVariables(cleanPatch.variables)
    }
    const parsed = environmentSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'El entorno no es válido.'
      )
    }
    const environments = [...this.state.environments]
    environments[index] = parsed.data
    this.commit({ ...this.state, environments })
    return cloneJson(parsed.data)
  }

  async deleteEnvironment(id: string): Promise<void> {
    this.ensureLoaded()
    if (!this.state.environments.some((item) => item.id === id)) {
      throw new StorageError('node_not_found', 'El entorno no existe.')
    }
    this.commit({
      ...this.state,
      environments: this.state.environments.filter((item) => item.id !== id)
    })
  }

  async listApis(): Promise<ApiProject[]> {
    this.ensureLoaded()
    return this.state.apis
      .map(projectFromStored)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async getApi(id: string): Promise<StoredApiProject | null> {
    this.ensureLoaded()
    const api = this.state.apis.find((item) => item.id === id)
    return api ? cloneJson(api) : null
  }

  private assertUniqueSlug(slug: string, ignoreId?: string): void {
    if (this.state.apis.some((item) => item.slug === slug && item.id !== ignoreId)) {
      throw new StorageError('slug_taken', `El slug «${slug}» ya está en uso.`)
    }
  }

  async createApi(input: NewApiProjectInput): Promise<StoredApiProject> {
    this.ensureLoaded()
    const timestamp = this.now().toISOString()
    const candidate: StoredApiProject = {
      id: this.newId(),
      name: typeof input.name === 'string' ? input.name.trim() : input.name,
      slug: typeof input.slug === 'string' ? input.slug.trim() : input.slug,
      description: input.description ?? '',
      corsOrigins: input.corsOrigins ?? ['*'],
      rateLimitPerMin: input.rateLimitPerMin ?? 60,
      createdAt: timestamp,
      updatedAt: timestamp,
      endpoints: []
    }
    const parsed = storedApiProjectSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La API no es válida.'
      )
    }
    this.assertUniqueSlug(parsed.data.slug)
    this.commit({ ...this.state, apis: [...this.state.apis, parsed.data] })
    return cloneJson(parsed.data)
  }

  async updateApi(id: string, patch: ApiProjectPatch): Promise<StoredApiProject> {
    this.ensureLoaded()
    const index = this.state.apis.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new StorageError('node_not_found', 'La API no existe.')
    }
    const current = this.state.apis[index] as StoredApiProject
    const cleanPatch = definedPatch(patch)
    const candidate: StoredApiProject = {
      ...cloneJson(current),
      ...cleanPatch,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: this.now().toISOString(),
      endpoints: cloneJson(current.endpoints)
    }
    if (typeof candidate.name === 'string') candidate.name = candidate.name.trim()
    if (typeof candidate.slug === 'string') candidate.slug = candidate.slug.trim()
    const parsed = storedApiProjectSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La API no es válida.'
      )
    }
    this.assertUniqueSlug(parsed.data.slug, id)
    const apis = [...this.state.apis]
    apis[index] = parsed.data
    this.commit({ ...this.state, apis })
    return cloneJson(parsed.data)
  }

  async deleteApi(id: string): Promise<void> {
    this.ensureLoaded()
    if (!this.state.apis.some((item) => item.id === id)) {
      throw new StorageError('node_not_found', 'La API no existe.')
    }
    this.commit({
      ...this.state,
      apis: this.state.apis.filter((item) => item.id !== id)
    })
  }

  private findEndpointLocation(
    endpointId: string
  ): { apiIndex: number; endpointIndex: number } | null {
    for (let apiIndex = 0; apiIndex < this.state.apis.length; apiIndex += 1) {
      const api = this.state.apis[apiIndex] as StoredApiProject
      const endpointIndex = api.endpoints.findIndex((item) => item.id === endpointId)
      if (endpointIndex !== -1) return { apiIndex, endpointIndex }
    }
    return null
  }

  async listEndpoints(apiId: string): Promise<ApiEndpoint[]> {
    this.ensureLoaded()
    const api = this.state.apis.find((item) => item.id === apiId)
    if (!api) throw new StorageError('node_not_found', 'La API no existe.')
    return cloneJson(api.endpoints)
  }

  async getEndpoint(endpointId: string): Promise<ApiEndpoint | null> {
    this.ensureLoaded()
    const location = this.findEndpointLocation(endpointId)
    if (!location) return null
    const api = this.state.apis[location.apiIndex] as StoredApiProject
    const endpoint = api.endpoints[location.endpointIndex]
    return endpoint ? cloneJson(endpoint) : null
  }

  private assertEndpointUnique(api: StoredApiProject, endpoint: ApiEndpoint): void {
    const duplicated = api.endpoints.some(
      (item) =>
        item.id !== endpoint.id &&
        item.method === endpoint.method &&
        normalizedApiPath(item.path) === normalizedApiPath(endpoint.path)
    )
    if (duplicated) {
      throw new StorageError(
        'endpoint_exists',
        `Ya existe un endpoint ${endpoint.method} ${endpoint.path} en esta API.`
      )
    }
  }

  private validateEndpointSteps(steps: FlowStep[]): void {
    const validation = validateFlow(steps)
    if (!validation.ok) {
      throw new StorageError(
        'invalid_input',
        validation.issues[0]?.message ?? 'El flujo del endpoint no es válido.'
      )
    }
  }

  async createEndpoint(apiId: string, input: NewApiEndpointInput): Promise<ApiEndpoint> {
    this.ensureLoaded()
    const apiIndex = this.state.apis.findIndex((item) => item.id === apiId)
    if (apiIndex === -1) {
      throw new StorageError('node_not_found', 'La API no existe.')
    }
    const api = this.state.apis[apiIndex] as StoredApiProject
    const timestamp = this.now().toISOString()
    const steps = input.steps && input.steps.length > 0 ? input.steps : [defaultResponseStep()]
    const candidate: ApiEndpoint = {
      id: this.newId(),
      apiId,
      name: input.name.trim(),
      method: input.method,
      path: normalizedApiPath(input.path),
      input: input.input ?? { fields: [] },
      steps,
      response: input.response ?? defaultResponseConfig(),
      published: input.published ?? false,
      ...(input.tests ? { tests: input.tests } : {}),
      createdAt: timestamp,
      updatedAt: timestamp
    }
    const parsed = apiEndpointSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'El endpoint no es válido.'
      )
    }
    this.assertEndpointUnique(api, parsed.data)
    this.validateEndpointSteps(parsed.data.steps)
    const apis = [...this.state.apis]
    apis[apiIndex] = {
      ...api,
      updatedAt: timestamp,
      endpoints: [...api.endpoints, parsed.data]
    }
    this.commit({ ...this.state, apis })
    return cloneJson(parsed.data)
  }

  async updateEndpoint(endpointId: string, patch: ApiEndpointPatch): Promise<ApiEndpoint> {
    this.ensureLoaded()
    const location = this.findEndpointLocation(endpointId)
    if (!location) {
      throw new StorageError('node_not_found', 'El endpoint no existe.')
    }
    const api = this.state.apis[location.apiIndex] as StoredApiProject
    const current = api.endpoints[location.endpointIndex] as ApiEndpoint
    const cleanPatch = definedPatch(patch)
    const timestamp = this.now().toISOString()
    const candidate: ApiEndpoint = {
      ...cloneJson(current),
      ...cleanPatch,
      id: current.id,
      apiId: current.apiId,
      createdAt: current.createdAt,
      updatedAt: timestamp
    }
    if (typeof candidate.name === 'string') candidate.name = candidate.name.trim()
    if (typeof candidate.path === 'string') candidate.path = normalizedApiPath(candidate.path)
    const parsed = apiEndpointSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'El endpoint no es válido.'
      )
    }
    this.assertEndpointUnique(api, parsed.data)
    if (cleanPatch.steps !== undefined) {
      this.validateEndpointSteps(parsed.data.steps)
    }
    const endpoints = [...api.endpoints]
    endpoints[location.endpointIndex] = parsed.data
    const apis = [...this.state.apis]
    apis[location.apiIndex] = { ...api, updatedAt: timestamp, endpoints }
    this.commit({ ...this.state, apis })
    return cloneJson(parsed.data)
  }

  async recordEndpointRun(endpointId: string, run: EndpointLastRun): Promise<void> {
    this.ensureLoaded()
    const location = this.findEndpointLocation(endpointId)
    if (!location) {
      throw new StorageError('node_not_found', 'El endpoint no existe.')
    }
    const api = this.state.apis[location.apiIndex] as StoredApiProject
    const current = api.endpoints[location.endpointIndex] as ApiEndpoint
    const candidate: ApiEndpoint = {
      ...cloneJson(current),
      lastRun: { ...run }
    }
    const parsed = apiEndpointSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError('invalid_input', 'No se pudo registrar la ejecución.')
    }
    const endpoints = [...api.endpoints]
    endpoints[location.endpointIndex] = parsed.data
    const apis = [...this.state.apis]
    apis[location.apiIndex] = { ...api, endpoints }
    this.commit({ ...this.state, apis })
  }

  async deleteEndpoint(endpointId: string): Promise<void> {
    this.ensureLoaded()
    const location = this.findEndpointLocation(endpointId)
    if (!location) {
      throw new StorageError('node_not_found', 'El endpoint no existe.')
    }
    const api = this.state.apis[location.apiIndex] as StoredApiProject
    const apis = [...this.state.apis]
    apis[location.apiIndex] = {
      ...api,
      updatedAt: this.now().toISOString(),
      endpoints: api.endpoints.filter((item) => item.id !== endpointId)
    }
    this.commit({ ...this.state, apis })
  }

  async listCustomTemplates(): Promise<CustomTemplate[]> {
    this.ensureLoaded()
    return this.state.templates
      .map((template) => cloneJson(template))
      .sort((a, b) => {
        if (a.updatedAt === b.updatedAt) return b.createdAt.localeCompare(a.createdAt)
        return b.updatedAt.localeCompare(a.updatedAt)
      })
  }

  async createCustomTemplate(input: NewCustomTemplateInput): Promise<CustomTemplate> {
    this.ensureLoaded()
    const timestamp = this.now().toISOString()
    const data = this.validateData(input.data)
    const slug = this.newId()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 32)
    let id = `custom_${slug || 'plantilla'}`.slice(0, 40)
    if (this.state.templates.some((template) => template.id === id)) {
      const suffix = this.newId()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 8)
      id = `custom_${slug.slice(0, 23)}_${suffix || 'x'}`.slice(0, 40)
    }
    const candidate = {
      id,
      name: typeof input.name === 'string' ? input.name.trim() : input.name,
      description:
        (typeof input.description === 'string' ? input.description.trim() : '') ||
        'Plantilla personalizada creada desde un nodo.',
      format: input.format,
      category: 'personal' as const,
      data,
      createdAt: timestamp,
      updatedAt: timestamp
    }
    const parsed = customTemplateSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La plantilla no es válida.'
      )
    }
    this.commit({ ...this.state, templates: [...this.state.templates, parsed.data] })
    return cloneJson(parsed.data)
  }

  async updateCustomTemplate(id: string, patch: CustomTemplatePatch): Promise<CustomTemplate> {
    this.ensureLoaded()
    const index = this.state.templates.findIndex((template) => template.id === id)
    if (index === -1) {
      throw new StorageError('node_not_found', 'La plantilla no existe.')
    }
    const current = this.state.templates[index] as CustomTemplate
    const cleanPatch = definedPatch(patch)
    const candidate: CustomTemplate = {
      ...cloneJson(current),
      ...cleanPatch,
      id: current.id,
      category: 'personal',
      format: current.format,
      data: current.data,
      createdAt: current.createdAt,
      updatedAt: this.now().toISOString()
    }
    if (typeof candidate.name === 'string') candidate.name = candidate.name.trim()
    if (typeof candidate.description === 'string')
      candidate.description = candidate.description.trim()
    const parsed = customTemplateSchema.safeParse(candidate)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'La plantilla no es válida.'
      )
    }
    const templates = [...this.state.templates]
    templates[index] = parsed.data
    this.commit({ ...this.state, templates })
    return cloneJson(parsed.data)
  }

  async deleteCustomTemplate(id: string): Promise<void> {
    this.ensureLoaded()
    if (!this.state.templates.some((template) => template.id === id)) {
      throw new StorageError('node_not_found', 'La plantilla no existe.')
    }
    this.commit({
      ...this.state,
      templates: this.state.templates.filter((template) => template.id !== id)
    })
  }

  async getDataSummary(): Promise<LocalDataSummary> {
    this.ensureLoaded()
    let endpoints = 0
    for (const api of this.state.apis) endpoints += api.endpoints.length
    return {
      nodes: this.state.nodes.length,
      templates: this.state.templates.length,
      versions: this.state.versions.length,
      requests: this.state.requests.length,
      environments: this.state.environments.length,
      apis: this.state.apis.length,
      endpoints,
      usedBytes: utf8ByteLength(this.serialize(this.state)),
      limitBytes: this.limitBytes
    }
  }

  async getStorageBreakdown(): Promise<LocalStorageBreakdown> {
    this.ensureLoaded()
    const bytes = (value: unknown) => utf8ByteLength(JSON.stringify(value))
    return {
      nodes: bytes(this.state.nodes),
      templates: bytes(this.state.templates),
      versions: bytes(this.state.versions),
      requests: bytes(this.state.requests),
      environments: bytes(this.state.environments),
      apis: bytes(this.state.apis),
      settings: bytes(this.state.settings)
    }
  }

  async getSettings(): Promise<WorkspaceSettings> {
    this.ensureLoaded()
    return parseWorkspaceSettings(this.state.settings)
  }

  async updateSettings(patch: Partial<WorkspaceSettings>): Promise<WorkspaceSettings> {
    this.ensureLoaded()
    const current = parseWorkspaceSettings(this.state.settings)
    const cleanPatch = definedPatch(patch)
    const parsed = workspaceSettingsSchema.safeParse({ ...current, ...cleanPatch })
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'Las preferencias no son válidas.'
      )
    }
    const settings: WorkspaceSettings = parsed.data
    this.commit({ ...this.state, settings: { ...this.state.settings, ...settings } })
    return { ...settings }
  }

  async resetSettings(): Promise<WorkspaceSettings> {
    this.ensureLoaded()
    const defaults = { ...DEFAULT_WORKSPACE_SETTINGS }
    this.commit({ ...this.state, settings: { ...defaults } })
    return defaults
  }

  /**
   * Restaura un backup JSON completo (estado de `nodi:v1`). Valida y migra antes
   * de reemplazar el estado; si la cuota falla no deja escrituras a medias.
   */
  async restoreBackup(text: string): Promise<void> {
    this.ensureLoaded()
    const parsed = parseLocalState(text)
    if (!parsed.ok) {
      throw new StorageError(
        parsed.code === 'unsupported_version' ? 'unsupported_version' : 'invalid_input',
        parsed.message
      )
    }
    const settings = parseWorkspaceSettings(parsed.state.settings)
    const next: LocalState = {
      ...parsed.state,
      settings: { ...settings },
      changesSinceBackup: 0,
      backupReminderDismissedAt: null
    }
    this.commit(next, { trackChange: false })
    this.corrupt = null
  }

  async clearData(scope: ClearDataScope): Promise<void> {
    this.ensureLoaded()
    if (scope === 'all') {
      this.commit(createEmptyLocalState(), { trackChange: false })
      this.corrupt = null
      return
    }
    if (scope === 'nodes') {
      this.commit({ ...this.state, nodes: [], versions: [] })
      return
    }
    if (scope === 'versions') {
      this.commit({ ...this.state, versions: [] })
      return
    }
    if (scope === 'playground') {
      this.commit({ ...this.state, requests: [], environments: [], requestHistory: [] })
      return
    }
    this.commit({ ...this.state, apis: [] })
  }

  async getUsage(): Promise<StorageUsage> {
    this.ensureLoaded()
    return {
      usedBytes: utf8ByteLength(this.serialize(this.state)),
      limitBytes: this.limitBytes
    }
  }

  /** Exporta una selección de datos como bundle portable; incluye nodos usados por APIs. */
  exportProjectBundle(selection: ProjectSelection): string {
    this.ensureLoaded()
    const nodeIds = new Set(selection.nodeIds ?? [])
    const requestIds = new Set(selection.requestIds ?? [])
    const environmentIds = new Set(selection.environmentIds ?? [])
    const apiIds = new Set(selection.apiIds ?? [])
    const templateIds = new Set(selection.templateIds ?? [])
    const apis = this.state.apis.filter((api) => apiIds.has(api.id))
    for (const api of apis) {
      for (const endpoint of api.endpoints) {
        for (const nodeId of collectNodeIdsFromSteps(endpoint.steps)) {
          if (this.state.nodes.some((node) => node.id === nodeId)) nodeIds.add(nodeId)
        }
      }
    }
    const bundle = {
      kind: PROJECT_BUNDLE_KIND,
      version: PROJECT_BUNDLE_VERSION,
      exportedAt: this.now().toISOString(),
      nodes: this.state.nodes.filter((node) => nodeIds.has(node.id)).map(cloneJson),
      requests: this.state.requests.filter((item) => requestIds.has(item.id)).map(cloneJson),
      environments: this.state.environments
        .filter((item) => environmentIds.has(item.id))
        .map(cloneJson),
      apis: apis.map(cloneJson),
      templates: this.state.templates.filter((item) => templateIds.has(item.id)).map(cloneJson)
    }
    return JSON.stringify(bundle, null, 2)
  }

  /** Importa un bundle de selección, resolviendo colisiones de ids/slugs y remapeando APIs. */
  async importProjectBundle(text: string): Promise<ProjectImportSummary> {
    this.ensureLoaded()
    let raw: unknown
    try {
      raw = JSON.parse(text) as unknown
    } catch {
      throw new StorageError('invalid_input', 'El archivo no es un bundle JSON válido.')
    }
    const parsed = projectBundleSchema.safeParse(raw)
    if (!parsed.success) {
      throw new StorageError(
        'invalid_input',
        parsed.error.issues[0]?.message ?? 'El bundle no es válido.'
      )
    }
    const bundle = parsed.data
    const nowIso = this.now().toISOString()

    const takenNodeIds = new Set(this.state.nodes.map((node) => node.id))
    const nodeMap = new Map<string, string>()
    const nodes = [...this.state.nodes]
    for (const node of bundle.nodes) {
      let id = node.id
      if (takenNodeIds.has(id)) {
        id = this.newId()
        let guard = 0
        while (takenNodeIds.has(id) && guard < 1000) {
          id = this.newId()
          guard += 1
        }
      }
      takenNodeIds.add(id)
      if (id !== node.id) nodeMap.set(node.id, id)
      nodes.push({ ...cloneJson(node), id })
    }

    const takenRequestIds = new Set(this.state.requests.map((item) => item.id))
    const requests = [...this.state.requests]
    for (const request of bundle.requests) {
      let id = request.id
      if (takenRequestIds.has(id)) {
        id = this.newId()
        let guard = 0
        while (takenRequestIds.has(id) && guard < 1000) {
          id = this.newId()
          guard += 1
        }
      }
      takenRequestIds.add(id)
      requests.push({ ...cloneJson(request), id })
    }

    const takenEnvironmentIds = new Set(this.state.environments.map((item) => item.id))
    const environments = [...this.state.environments]
    for (const environment of bundle.environments) {
      let id = environment.id
      if (takenEnvironmentIds.has(id)) {
        id = this.newId()
        let guard = 0
        while (takenEnvironmentIds.has(id) && guard < 1000) {
          id = this.newId()
          guard += 1
        }
      }
      takenEnvironmentIds.add(id)
      environments.push({ ...cloneJson(environment), id })
    }

    const takenTemplateIds = new Set(this.state.templates.map((item) => item.id))
    const templates = [...this.state.templates]
    for (const template of bundle.templates) {
      let id = template.id
      if (takenTemplateIds.has(id)) {
        const suffix =
          this.newId()
            .replace(/[^a-z0-9]/gi, '')
            .toLowerCase()
            .slice(0, 16) || 'copia'
        id = `custom_${suffix}`
        let guard = 2
        while (takenTemplateIds.has(id)) {
          id = `custom_${suffix}${guard}`
          guard += 1
        }
      }
      takenTemplateIds.add(id)
      templates.push({ ...cloneJson(template), id })
    }

    const takenApiIds = new Set(this.state.apis.map((item) => item.id))
    const takenSlugs = new Set(this.state.apis.map((item) => item.slug))
    const takenEndpointIds = new Set(
      this.state.apis.flatMap((item) => item.endpoints.map((endpoint) => endpoint.id))
    )
    const apis = [...this.state.apis]
    for (const api of bundle.apis) {
      let apiId = api.id
      if (takenApiIds.has(apiId)) {
        apiId = this.newId()
        let guard = 0
        while (takenApiIds.has(apiId) && guard < 1000) {
          apiId = this.newId()
          guard += 1
        }
      }
      takenApiIds.add(apiId)
      let slug = api.slug
      if (takenSlugs.has(slug)) {
        let counter = 2
        while (takenSlugs.has(`${api.slug.slice(0, 36).replace(/-+$/g, '')}-${counter}`)) {
          counter += 1
        }
        slug = `${api.slug.slice(0, 36).replace(/-+$/g, '')}-${counter}`.slice(0, 40)
      }
      takenSlugs.add(slug)
      const endpoints = api.endpoints.map((endpoint) => {
        let endpointId = this.newId()
        let guard = 0
        while (takenEndpointIds.has(endpointId) && guard < 1000) {
          endpointId = this.newId()
          guard += 1
        }
        takenEndpointIds.add(endpointId)
        return {
          ...cloneJson(endpoint),
          id: endpointId,
          apiId,
          steps: remapNodeIdsInSteps(endpoint.steps, nodeMap)
        }
      })
      apis.push({
        ...cloneJson(api),
        id: apiId,
        slug,
        endpoints,
        updatedAt: nowIso
      })
    }

    const nextState: LocalState = {
      ...this.state,
      nodes,
      requests,
      environments,
      apis,
      templates
    }
    const validated = stateSchema.safeParse(nextState)
    if (!validated.success) {
      throw new StorageError(
        'invalid_input',
        validated.error.issues[0]?.message ?? 'El bundle importado no es válido.'
      )
    }
    this.commit(validated.data)
    return {
      nodes: bundle.nodes.length,
      requests: bundle.requests.length,
      environments: bundle.environments.length,
      apis: bundle.apis.length,
      templates: bundle.templates.length
    }
  }

  /** Backup legible del estado actual (para exportar/descargar antes de sobrescribir). */
  exportBackup(): string {
    this.ensureLoaded()
    return JSON.stringify(this.state, null, 2)
  }

  /** Marca el backup como exportado y reinicia el contador de cambios sin respaldar. */
  markBackupExported(): void {
    this.ensureLoaded()
    this.commit(
      {
        ...this.state,
        lastBackupAt: this.now().toISOString(),
        changesSinceBackup: 0,
        backupReminderDismissedAt: null
      },
      { trackChange: false }
    )
  }

  /** Pospone el recordatorio de backup hasta el siguiente umbral de cambios. */
  dismissBackupReminder(): void {
    this.ensureLoaded()
    this.commit(
      {
        ...this.state,
        backupReminderDismissedAt: this.state.changesSinceBackup ?? 0
      },
      { trackChange: false }
    )
  }

  getBackupStatus(): BackupStatus {
    this.ensureLoaded()
    const changesSinceBackup = this.state.changesSinceBackup ?? 0
    const dismissedAt = this.state.backupReminderDismissedAt ?? null
    const reminderDue =
      changesSinceBackup >= BACKUP_REMINDER_THRESHOLD &&
      (dismissedAt === null || changesSinceBackup >= dismissedAt + BACKUP_REMINDER_THRESHOLD)
    return {
      changesSinceBackup,
      lastBackupAt: this.state.lastBackupAt ?? null,
      reminderDue,
      threshold: BACKUP_REMINDER_THRESHOLD
    }
  }
}
