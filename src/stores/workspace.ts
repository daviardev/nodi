import { create } from 'zustand'
import type { LocalStorageAdapter } from '@/storage/local'
import {
  BUILT_IN_TEMPLATES,
  cloneTemplateData,
  findTemplateById,
  getTemplateById,
  type CustomTemplate
} from '@/domain/node/templates'
import type { DataValue, FormatId, NodeDocument, NodeVersion } from '@/domain/node/types'
import { replaceTreeStrings } from '@/domain/node/search'
import { findNodeReferences, type NodeReference } from '@/domain/api/references'
import { applyLanguage } from '@/i18n'
import { applyMotionPreference } from '@/lib/motion'
import { applyResolvedTheme, resolveThemePreference, type ResolvedTheme } from '@/lib/theme'
import {
  DEFAULT_WORKSPACE_SETTINGS,
  LOCAL_STORAGE_LIMIT_BYTES,
  StorageError,
  getLocalAdapter,
  isStorageError,
  preloadLocalAdapter,
  resetLocalAdapter,
  BACKUP_REMINDER_THRESHOLD,
  type BackupStatus,
  type ClearDataScope,
  type CorruptBackup,
  type LocalDataSummary,
  type LocalStorageBreakdown,
  type NewNodeInput,
  type NodeSummary,
  type StorageErrorCode,
  type StorageUsage,
  type WorkspaceSettings
} from '@/storage'

export type ActionResult<T> =
  { ok: true; value: T } | { ok: false; code: StorageErrorCode | 'unknown' }

export interface QuotaState {
  usedBytes: number
  limitBytes: number | null
}

export interface SaveTemplateInput {
  name: string
  description?: string
}

export interface WorkspaceState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  nodes: NodeSummary[]
  customTemplates: CustomTemplate[]
  usage: StorageUsage
  corrupt: CorruptBackup | null
  lastError: string | null
  createSheetOpen: boolean
  createSheetTemplateId: string | null
  deleteTarget: NodeSummary | null
  deleteLoading: boolean
  deleteReferences: NodeReference[]
  quota: QuotaState | null
  authNoticeOpen: boolean
  settings: WorkspaceSettings
  resolvedTheme: ResolvedTheme
  summary: LocalDataSummary
  breakdown: LocalStorageBreakdown
  backup: BackupStatus

  init: () => Promise<void>
  refreshTheme: () => void
  refresh: () => Promise<void>
  loadNode: (id: string) => Promise<ActionResult<NodeDocument | null>>
  openCreateSheet: (templateId?: string) => void
  closeCreateSheet: () => void
  createNode: (input: NewNodeInput) => Promise<ActionResult<NodeDocument>>
  createFromTemplate: (templateId: string, name?: string) => Promise<ActionResult<NodeDocument>>
  saveNodeAsTemplate: (
    nodeId: string,
    input: SaveTemplateInput
  ) => Promise<ActionResult<CustomTemplate>>
  updateCustomTemplate: (
    id: string,
    input: SaveTemplateInput
  ) => Promise<ActionResult<CustomTemplate>>
  duplicateCustomTemplate: (id: string) => Promise<ActionResult<CustomTemplate>>
  deleteCustomTemplate: (id: string) => Promise<ActionResult<void>>
  importCustomTemplate: (input: {
    name: string
    description?: string
    format: FormatId
    data: DataValue
  }) => Promise<ActionResult<CustomTemplate>>
  listNodeVersions: (nodeId: string) => Promise<ActionResult<NodeVersion[]>>
  createNodeVersion: (nodeId: string, label?: string) => Promise<ActionResult<NodeVersion>>
  restoreNodeVersion: (versionId: string) => Promise<ActionResult<NodeDocument>>
  deleteNodeVersion: (versionId: string) => Promise<ActionResult<void>>
  renameNode: (id: string, name: string) => Promise<ActionResult<NodeDocument>>
  duplicateNode: (id: string) => Promise<ActionResult<NodeDocument>>
  requestDelete: (node: NodeSummary) => void
  cancelDelete: () => void
  confirmDelete: () => Promise<ActionResult<void>>
  deleteNodes: (ids: string[]) => Promise<ActionResult<number>>
  replaceInNodes: (
    query: string,
    replacement: string
  ) => Promise<ActionResult<{ nodes: number; replacements: number }>>
  dismissCorruptBackup: () => void
  exportBackup: () => ActionResult<string>
  markBackupExported: () => void
  dismissBackupReminder: () => void
  updateSettings: (patch: Partial<WorkspaceSettings>) => Promise<ActionResult<WorkspaceSettings>>
  resetSettings: () => Promise<ActionResult<WorkspaceSettings>>
  restoreBackup: (text: string) => Promise<ActionResult<void>>
  clearData: (scope: ClearDataScope) => Promise<ActionResult<void>>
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
    customTemplates: [] as CustomTemplate[],
    usage: { usedBytes: 0, limitBytes: LOCAL_STORAGE_LIMIT_BYTES } as StorageUsage,
    corrupt: null as CorruptBackup | null,
    lastError: null as string | null,
    createSheetOpen: false,
    createSheetTemplateId: null as string | null,
    deleteTarget: null as NodeSummary | null,
    deleteLoading: false,
    deleteReferences: [] as NodeReference[],
    quota: null as QuotaState | null,
    authNoticeOpen: false,
    settings: { ...DEFAULT_WORKSPACE_SETTINGS },
    resolvedTheme: 'light' as ResolvedTheme,
    summary: {
      nodes: 0,
      templates: 0,
      versions: 0,
      requests: 0,
      environments: 0,
      apis: 0,
      endpoints: 0,
      usedBytes: 0,
      limitBytes: LOCAL_STORAGE_LIMIT_BYTES
    } as LocalDataSummary,
    breakdown: {
      nodes: 0,
      templates: 0,
      versions: 0,
      requests: 0,
      environments: 0,
      apis: 0,
      settings: 0
    } as LocalStorageBreakdown,
    backup: {
      changesSinceBackup: 0,
      lastBackupAt: null,
      reminderDue: false,
      threshold: BACKUP_REMINDER_THRESHOLD
    } as BackupStatus
  }
}

async function applyAppearance(settings: WorkspaceSettings): Promise<ResolvedTheme> {
  applyMotionPreference(settings.reduceMotion)
  await applyLanguage(settings.language)
  const resolved = resolveThemePreference(settings.theme)
  applyResolvedTheme(resolved)
  return resolved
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
      const [nodes, summary, customTemplates, breakdown] = await Promise.all([
        adapter.listNodes(),
        adapter.getDataSummary(),
        adapter.listCustomTemplates(),
        adapter.getStorageBreakdown()
      ])
      set({
        nodes,
        customTemplates,
        summary,
        breakdown,
        backup: adapter.getBackupStatus(),
        usage: { usedBytes: summary.usedBytes, limitBytes: summary.limitBytes }
      })
    }

    return {
      ...initialState(),

      async init() {
        if (get().status === 'loading' || get().status === 'ready') return
        set({ status: 'loading', lastError: null })
        try {
          await preloadLocalAdapter()
          const adapter = getAdapter()
          const [nodes, summary, settings, customTemplates, breakdown] = await Promise.all([
            adapter.listNodes(),
            adapter.getDataSummary(),
            adapter.getSettings(),
            adapter.listCustomTemplates(),
            adapter.getStorageBreakdown()
          ])
          const resolvedTheme = await applyAppearance(settings)
          set({
            nodes,
            customTemplates,
            summary,
            breakdown,
            backup: adapter.getBackupStatus(),
            usage: { usedBytes: summary.usedBytes, limitBytes: summary.limitBytes },
            settings,
            resolvedTheme,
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

      refreshTheme() {
        const resolvedTheme = resolveThemePreference(get().settings.theme)
        applyResolvedTheme(resolvedTheme)
        set({ resolvedTheme })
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
        const template =
          getTemplateById(templateId) ??
          findTemplateById(get().customTemplates, templateId) ??
          findTemplateById(BUILT_IN_TEMPLATES, templateId)
        if (!template) return { ok: false, code: 'unknown' }
        return get().createNode({
          name: name?.trim() ? name : template.name,
          format: template.format,
          data: cloneTemplateData(template)
        })
      },

      async saveNodeAsTemplate(nodeId, input) {
        try {
          const adapter = getAdapter()
          const node = await adapter.getNode(nodeId)
          if (!node) return { ok: false, code: 'node_not_found' }
          const template = await adapter.createCustomTemplate({
            name: input.name,
            description: input.description,
            format: node.format,
            data: node.data
          })
          await reload()
          return { ok: true, value: template }
        } catch (error) {
          return handleError(error)
        }
      },

      async updateCustomTemplate(id, input) {
        try {
          const template = await getAdapter().updateCustomTemplate(id, {
            name: input.name,
            description: input.description
          })
          await reload()
          return { ok: true, value: template }
        } catch (error) {
          return handleError(error)
        }
      },

      async duplicateCustomTemplate(id) {
        try {
          const adapter = getAdapter()
          const source = findTemplateById(get().customTemplates, id)
          if (!source) return { ok: false, code: 'node_not_found' }
          const suffix = ' (copia)'
          const baseName =
            source.name.length + suffix.length <= 80
              ? `${source.name}${suffix}`
              : `${source.name.slice(0, 80 - suffix.length)}${suffix}`
          const template = await adapter.createCustomTemplate({
            name: baseName,
            description: source.description,
            format: source.format,
            data: source.data
          })
          await reload()
          return { ok: true, value: template }
        } catch (error) {
          return handleError(error)
        }
      },

      async deleteCustomTemplate(id) {
        try {
          await getAdapter().deleteCustomTemplate(id)
          await reload()
          return { ok: true, value: undefined }
        } catch (error) {
          return handleError(error)
        }
      },

      async importCustomTemplate(input) {
        try {
          const template = await getAdapter().createCustomTemplate({
            name: input.name,
            description: input.description,
            format: input.format,
            data: input.data
          })
          await reload()
          return { ok: true, value: template }
        } catch (error) {
          return handleError(error)
        }
      },

      async listNodeVersions(nodeId) {
        try {
          const versions = await getAdapter().listNodeVersions(nodeId)
          return { ok: true, value: versions }
        } catch (error) {
          return handleError(error)
        }
      },

      async createNodeVersion(nodeId, label) {
        try {
          const version = await getAdapter().createNodeVersion(nodeId, label)
          return { ok: true, value: version }
        } catch (error) {
          return handleError(error)
        }
      },

      async restoreNodeVersion(versionId) {
        try {
          const node = await getAdapter().restoreNodeVersion(versionId)
          await reload()
          return { ok: true, value: node }
        } catch (error) {
          return handleError(error)
        }
      },

      async deleteNodeVersion(versionId) {
        try {
          await getAdapter().deleteNodeVersion(versionId)
          return { ok: true, value: undefined }
        } catch (error) {
          return handleError(error)
        }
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
        set({ deleteTarget: node, deleteReferences: [] })
        void getAdapter()
          .listApis()
          .then(async (apis) => {
            if (get().deleteTarget?.id !== node.id) return
            const detailed = (
              await Promise.all(apis.map((api) => getAdapter().getApi(api.id)))
            ).filter((api) => api !== null)
            if (get().deleteTarget?.id !== node.id) return
            set({ deleteReferences: findNodeReferences(node.id, detailed) })
          })
          .catch(() => undefined)
      },

      cancelDelete() {
        if (get().deleteLoading) return
        set({ deleteTarget: null, deleteReferences: [] })
      },

      async confirmDelete() {
        const target = get().deleteTarget
        if (!target) return { ok: false, code: 'node_not_found' }
        set({ deleteLoading: true })
        try {
          await getAdapter().deleteNode(target.id)
          await reload()
          set({ deleteTarget: null, deleteLoading: false, deleteReferences: [] })
          return { ok: true, value: undefined }
        } catch (error) {
          const result = await handleError(error)
          set({ deleteLoading: false })
          return result
        }
      },

      async deleteNodes(ids) {
        try {
          const adapter = getAdapter()
          for (const id of ids) await adapter.deleteNode(id)
          await reload()
          return { ok: true, value: ids.length }
        } catch (error) {
          await reload().catch(() => undefined)
          return handleError(error)
        }
      },

      async replaceInNodes(query, replacement) {
        try {
          const adapter = getAdapter()
          const summaries = await adapter.listNodes()
          let nodes = 0
          let replacements = 0
          for (const summary of summaries) {
            const node = await adapter.getNode(summary.id)
            if (!node) continue
            const result = replaceTreeStrings(node.data, query, replacement)
            if (result.count === 0) continue
            await adapter.updateNode(node.id, { data: result.data })
            nodes += 1
            replacements += result.count
          }
          await reload()
          return { ok: true, value: { nodes, replacements } }
        } catch (error) {
          await reload().catch(() => undefined)
          return handleError(error)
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

      markBackupExported() {
        const adapter = getAdapter()
        try {
          adapter.markBackupExported()
          set({ backup: adapter.getBackupStatus() })
        } catch {
          /* el recordatorio es best-effort */
        }
      },

      dismissBackupReminder() {
        const adapter = getAdapter()
        try {
          adapter.dismissBackupReminder()
          set({ backup: adapter.getBackupStatus() })
        } catch {
          /* el recordatorio es best-effort */
        }
      },

      async updateSettings(patch) {
        try {
          const settings = await getAdapter().updateSettings(patch)
          const resolvedTheme = await applyAppearance(settings)
          set({ settings, resolvedTheme })
          return { ok: true, value: settings }
        } catch (error) {
          return handleError(error)
        }
      },

      async resetSettings() {
        try {
          const settings = await getAdapter().resetSettings()
          const resolvedTheme = await applyAppearance(settings)
          set({ settings, resolvedTheme })
          return { ok: true, value: settings }
        } catch (error) {
          return handleError(error)
        }
      },

      async restoreBackup(text) {
        try {
          await getAdapter().restoreBackup(text)
          await reload()
          const adapter = getAdapter()
          const settings = await adapter.getSettings()
          const resolvedTheme = await applyAppearance(settings)
          set({ settings, resolvedTheme, corrupt: adapter.getCorruptBackup() })
          return { ok: true, value: undefined }
        } catch (error) {
          return handleError(error)
        }
      },

      async clearData(scope) {
        try {
          const adapter = getAdapter()
          await adapter.clearData(scope)
          await reload()
          if (scope === 'all') {
            const settings = await adapter.getSettings()
            const resolvedTheme = await applyAppearance(settings)
            set({ settings, resolvedTheme, corrupt: adapter.getCorruptBackup() })
          }
          return { ok: true, value: undefined }
        } catch (error) {
          return handleError(error)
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
