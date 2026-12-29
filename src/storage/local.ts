import { z } from 'zod'
import { nodeDocumentSchema, formatIdSchema, nodeNameSchema } from '@/domain/node/schema'
import { validateTree } from '@/domain/node/tree-ops'
import type { DataValue, FormatId, NodeDocument } from '@/domain/node/types'
import { deepCloneValue } from '@/domain/node/value'
import {
  StorageError,
  type NewNodeInput,
  type NodePatch,
  type NodeSummary,
  type StorageAdapter,
  type StorageUsage
} from './adapter'
import { LOCAL_STORAGE_LIMIT_BYTES, isQuotaExceededError, utf8ByteLength } from './quota'

export const LOCAL_STORAGE_KEY = 'nodi:v1'
export const CURRENT_LOCAL_VERSION = 1

/** Estado persistido en `nodi:v1` (AGENTS.md §7.4). */
export interface LocalState {
  version: 1
  nodes: NodeDocument[]
  /** Reservados para fases posteriores (F4/F6/F7); se preservan al migrar. */
  requests: unknown[]
  environments: unknown[]
  apis: unknown[]
  settings: Record<string, unknown>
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
  requests: z.array(z.unknown()).default([]),
  environments: z.array(z.unknown()).default([]),
  apis: z.array(z.unknown()).default([]),
  settings: z.record(z.string(), z.unknown()).default({})
})

export function createEmptyLocalState(): LocalState {
  return {
    version: CURRENT_LOCAL_VERSION,
    nodes: [],
    requests: [],
    environments: [],
    apis: [],
    settings: {}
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

  private commit(next: LocalState): void {
    const serialized = this.serialize(next)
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

    this.state = next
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
    this.commit({ ...this.state, nodes: this.state.nodes.filter((item) => item.id !== id) })
  }

  async getUsage(): Promise<StorageUsage> {
    this.ensureLoaded()
    return {
      usedBytes: utf8ByteLength(this.serialize(this.state)),
      limitBytes: this.limitBytes
    }
  }

  /** Backup legible del estado actual (para exportar/descargar antes de sobrescribir). */
  exportBackup(): string {
    this.ensureLoaded()
    return JSON.stringify(this.state, null, 2)
  }
}
