import { create } from 'zustand'
import { cloneTemplateData, getTemplateById } from '@/domain/node/templates'
import type { NodeDocument } from '@/domain/node/types'
import {
  LOCAL_STORAGE_LIMIT_BYTES,
  LocalStorageAdapter,
  StorageError,
  getLocalAdapter,
  isStorageError,
  resetLocalAdapter,
  type CorruptBackup,
  type NewNodeInput,
  type NodeSummary,
  type StorageErrorCode,
  type StorageUsage
} from '@/storage'

export type ActionResult<T> =
  { ok: true; value: T } | { ok: false; code: StorageErrorCode | 'unknown' }

export interface QuotaState {
  usedBytes: number
  limitBytes: number | null
}

export interface WorkspaceState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  nodes: NodeSummary[]
  usage: StorageUsage
  corrupt: CorruptBackup | null
  lastError: string | null
  createSheetOpen: boolean
  createSheetTemplateId: string | null
  deleteTarget: NodeSummary | null
  deleteLoading: boolean
  quota: QuotaState | null
  authNoticeOpen: boolean

  init: () => Promise<void>
  refresh: () => Promise<void>
  loadNode: (id: string) => Promise<ActionResult<NodeDocument | null>>
  openCreateSheet: (templateId?: string) => void
  closeCreateSheet: () => void
  createNode: (input: NewNodeInput) => Promise<ActionResult<NodeDocument>>
  createFromTemplate: (templateId: string, name?: string) => Promise<ActionResult<NodeDocument>>
  renameNode: (id: string, name: string) => Promise<ActionResult<NodeDocument>>
  duplicateNode: (id: string) => Promise<ActionResult<NodeDocument>>
  requestDelete: (node: NodeSummary) => void
  cancelDelete: () => void
  confirmDelete: () => Promise<ActionResult<void>>
  dismissCorruptBackup: () => void
  exportBackup: () => ActionResult<string>
  dismissQuota: () => void
  reportQuotaExceeded: () => Promise<void>
  openAuthNotice: () => void
  closeAuthNotice: () => void
  clearError: () => void
}

function initialState() {
  return {
    status: 'idle' as const,
    nodes: [] as NodeSummary[],
    usage: { usedBytes: 0, limitBytes: LOCAL_STORAGE_LIMIT_BYTES } as StorageUsage,
    corrupt: null as CorruptBackup | null,
    lastError: null as string | null,
    createSheetOpen: false,
    createSheetTemplateId: null as string | null,
    deleteTarget: null as NodeSummary | null,
    deleteLoading: false,
    quota: null as QuotaState | null,
    authNoticeOpen: false
  }
}

function duplicateName(name: string): string {
  const suffix = ' (copia)'
  const max = 120
  if (name.length + suffix.length <= max) return `${name}${suffix}`
  return `${name.slice(0, max - suffix.length)}${suffix}`
}

/**
 * Fábrica del store del workspace (invitado). Recibe el proveedor del
 * adaptador local para poder testearse con un almacenamiento simulado.
 */
export function createWorkspaceStore(getAdapter: () => LocalStorageAdapter) {
  return create<WorkspaceState>()((set, get) => {
    const handleError = async (error: unknown): Promise<ActionResult<never>> => {
      if (isStorageError(error)) {
        if (error.code === 'quota_exceeded') {
          let usage = get().usage
          try {
            usage = await getAdapter().getUsage()
          } catch {
            /* conserva la última medición conocida */
          }
          set({
            quota: { usedBytes: usage.usedBytes, limitBytes: usage.limitBytes },
            lastError: error.message
          })
        } else {
          set({ lastError: error.message })
        }
        return { ok: false, code: error.code }
      }
      set({ lastError: error instanceof Error ? error.message : 'Error inesperado' })
      return { ok: false, code: 'unknown' }
    }

    const reload = async (): Promise<void> => {
      const adapter = getAdapter()
      const [nodes, usage] = await Promise.all([adapter.listNodes(), adapter.getUsage()])
      set({ nodes, usage })
    }

    return {
      ...initialState(),

      async init() {
        if (get().status === 'loading' || get().status === 'ready') return
        set({ status: 'loading', lastError: null })
        try {
          const adapter = getAdapter()
          const [nodes, usage] = await Promise.all([adapter.listNodes(), adapter.getUsage()])
          set({
            nodes,
            usage,
            corrupt: adapter.getCorruptBackup(),
            status: 'ready'
          })
        } catch (error) {
          if (isStorageError(error)) {
            set({ status: 'error', lastError: error.message })
          } else {
            set({ status: 'error', lastError: 'No se pudo leer el almacenamiento local.' })
          }
        }
      },

      async refresh() {
        try {
          await reload()
          set({ status: 'ready', corrupt: getAdapter().getCorruptBackup() })
        } catch (error) {
          await handleError(error)
        }
      },

      async loadNode(id) {
        try {
          const node = await getAdapter().getNode(id)
          return { ok: true, value: node }
        } catch (error) {
          return handleError(error)
        }
      },

      openCreateSheet(templateId) {
        set({ createSheetOpen: true, createSheetTemplateId: templateId ?? null })
      },

      closeCreateSheet() {
        set({ createSheetOpen: false, createSheetTemplateId: null })
      },

      async createNode(input) {
        try {
          const node = await getAdapter().createNode(input)
          await reload()
          return { ok: true, value: node }
        } catch (error) {
          return handleError(error)
        }
      },

      async createFromTemplate(templateId, name) {
        const template = getTemplateById(templateId)
        if (!template) return { ok: false, code: 'unknown' }
        return get().createNode({
          name: name?.trim() ? name : template.name,
          format: template.format,
          data: cloneTemplateData(template)
        })
      },

      async renameNode(id, name) {
        try {
          const node = await getAdapter().updateNode(id, { name })
          await reload()
          return { ok: true, value: node }
        } catch (error) {
          return handleError(error)
        }
      },

      async duplicateNode(id) {
        try {
          const adapter = getAdapter()
          const source = await adapter.getNode(id)
          if (!source) return { ok: false, code: 'node_not_found' }
          const node = await adapter.createNode({
            name: duplicateName(source.name),
            format: source.format,
            data: source.data
          })
          await reload()
          return { ok: true, value: node }
        } catch (error) {
          return handleError(error)
        }
      },

      requestDelete(node) {
        set({ deleteTarget: node })
      },

      cancelDelete() {
        if (get().deleteLoading) return
        set({ deleteTarget: null })
      },

      async confirmDelete() {
        const target = get().deleteTarget
        if (!target) return { ok: false, code: 'node_not_found' }
        set({ deleteLoading: true })
        try {
          await getAdapter().deleteNode(target.id)
          await reload()
          set({ deleteTarget: null, deleteLoading: false })
          return { ok: true, value: undefined }
        } catch (error) {
          const result = await handleError(error)
          set({ deleteLoading: false })
          return result
        }
      },

      dismissCorruptBackup() {
        getAdapter().dismissCorruptBackup()
        set({ corrupt: null })
      },

      exportBackup() {
        try {
          return { ok: true, value: getAdapter().exportBackup() }
        } catch (error) {
          if (isStorageError(error)) return { ok: false, code: error.code }
          return { ok: false, code: 'unknown' }
        }
      },

      dismissQuota() {
        set({ quota: null })
      },

      async reportQuotaExceeded() {
        let usage = get().usage
        try {
          usage = await getAdapter().getUsage()
        } catch {
          /* conserva la última medición conocida */
        }
        set({ quota: { usedBytes: usage.usedBytes, limitBytes: usage.limitBytes } })
      },

      openAuthNotice() {
        set({ authNoticeOpen: true })
      },

      closeAuthNotice() {
        set({ authNoticeOpen: false })
      },

      clearError() {
        set({ lastError: null })
      }
    }
  })
}

export const useWorkspaceStore = createWorkspaceStore(getLocalAdapter)

/** Utilidad para tests: reinicia el store y el adaptador por defecto. */
export function resetWorkspaceStore(): void {
  resetLocalAdapter()
  useWorkspaceStore.setState(initialState())
}

export function isQuotaResult(result: ActionResult<unknown>): boolean {
  return !result.ok && result.code === 'quota_exceeded'
}

export { StorageError }
