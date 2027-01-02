import type { DataValue, FormatId, NodeDocument } from '@/domain/node/types'

/** Resumen ligero de un nodo para listados. */
export interface NodeSummary {
  id: string
  name: string
  format: FormatId
  createdAt: string
  updatedAt: string
}

export interface NewNodeInput {
  name: string
  format: FormatId
  data?: DataValue
}

export interface NodePatch {
  name?: string
  format?: FormatId
  data?: DataValue
}

export interface StorageUsage {
  usedBytes: number
  limitBytes: number | null
}

export const LOCAL_STORAGE_KEY = 'nodi:v1'

export type StorageKind = 'local' | 'cloud'

export type StorageErrorCode =
  | 'quota_exceeded'
  | 'node_not_found'
  | 'slug_taken'
  | 'endpoint_exists'
  | 'conflict'
  | 'invalid_input'
  | 'unsupported_version'
  | 'storage_unavailable'
  | 'corrupt_state'

/** Error tipado de la capa de persistencia (la UI mapea `code` a copy). */
export class StorageError extends Error {
  readonly code: StorageErrorCode

  constructor(code: StorageErrorCode, message: string) {
    super(message)
    this.name = 'StorageError'
    this.code = code
  }
}

export function isStorageError(error: unknown, code?: StorageErrorCode): error is StorageError {
  return error instanceof StorageError && (code === undefined || error.code === code)
}

/**
 * Contrato de persistencia (AGENTS.md §7.4). Lo cumplen el adaptador local
 * (`nodi:v1`) y, en F4, el adaptador de nube (Supabase).
 */
export interface StorageAdapter {
  readonly kind: StorageKind
  listNodes(): Promise<NodeSummary[]>
  getNode(id: string): Promise<NodeDocument | null>
  createNode(input: NewNodeInput): Promise<NodeDocument>
  updateNode(id: string, patch: NodePatch, opts?: { baseUpdatedAt?: string }): Promise<NodeDocument>
  deleteNode(id: string): Promise<void>
  getUsage(): Promise<StorageUsage>
}
