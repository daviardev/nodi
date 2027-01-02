export {
  LOCAL_STORAGE_KEY,
  StorageError,
  isStorageError,
  type NewNodeInput,
  type NodePatch,
  type NodeSummary,
  type StorageAdapter,
  type StorageErrorCode,
  type StorageKind,
  type StorageUsage
} from './adapter'
export {
  LOCAL_STORAGE_LIMIT_BYTES,
  formatBytes,
  isQuotaExceededError,
  utf8ByteLength
} from './quota'
export { createBackupFilename, corruptBackupText, downloadTextFile } from './backup'
export {
  BACKUP_REMINDER_THRESHOLD,
  DEFAULT_WORKSPACE_SETTINGS,
  EDITOR_VIEW_IDS,
  LANGUAGES,
  THEME_PREFERENCES,
  type BackupStatus,
  type ClearDataScope,
  type LocalDataSummary,
  type LocalStorageBreakdown,
  type ThemePreference,
  type AppLanguage,
  type WorkspaceEditorView,
  type WorkspaceSettings
} from './settings'
export { getLocalAdapter, preloadLocalAdapter, resetLocalAdapter } from './instance'
export type {
  CorruptBackup,
  CustomTemplatePatch,
  LocalState,
  LocalStorageAdapter,
  LocalStorageAdapterOptions,
  MigrateResult,
  NewCustomTemplateInput,
  StorageLike
} from './local'

export type { ProjectBundle, ProjectImportSummary, ProjectSelection } from './project-bundle-schema'
