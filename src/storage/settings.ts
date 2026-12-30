import { z } from 'zod'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'

export const EDITOR_VIEW_IDS = ['tree', 'table', 'code', 'graph'] as const
export type WorkspaceEditorView = (typeof EDITOR_VIEW_IDS)[number]

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export const LANGUAGES = ['es', 'en'] as const
export type AppLanguage = (typeof LANGUAGES)[number]

/** Preferencias del workspace guardadas en `nodi:v1.settings`. */
export interface WorkspaceSettings {
  defaultFormat: FormatId
  defaultEditorView: WorkspaceEditorView
  theme: ThemePreference
  reduceMotion: boolean
  language: AppLanguage
  autoVersions: boolean
}

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  defaultFormat: 'json',
  defaultEditorView: 'tree',
  theme: 'light',
  reduceMotion: false,
  language: 'es',
  autoVersions: false
}

export const workspaceSettingsSchema: z.ZodType<WorkspaceSettings> = z.object({
  defaultFormat: z.enum(FORMAT_IDS).default('json'),
  defaultEditorView: z.enum(EDITOR_VIEW_IDS).default('tree'),
  theme: z.enum(THEME_PREFERENCES).default('light'),
  reduceMotion: z.boolean().default(false),
  language: z.enum(LANGUAGES).default('es'),
  autoVersions: z.boolean().default(false)
})

/** Normaliza las preferencias guardadas; cualquier valor ausente/inválido vuelve al default. */
export function parseWorkspaceSettings(raw: unknown): WorkspaceSettings {
  const parsed = workspaceSettingsSchema.safeParse(raw)
  return parsed.success ? parsed.data : { ...DEFAULT_WORKSPACE_SETTINGS }
}

export interface LocalDataSummary {
  nodes: number
  templates: number
  versions: number
  requests: number
  environments: number
  apis: number
  endpoints: number
  usedBytes: number
  limitBytes: number
}

export interface LocalStorageBreakdown {
  nodes: number
  templates: number
  versions: number
  requests: number
  environments: number
  apis: number
  settings: number
}

export type ClearDataScope = 'nodes' | 'versions' | 'playground' | 'apis' | 'all'

/** Número de cambios locales entre recordatorios de backup. */
export const BACKUP_REMINDER_THRESHOLD = 10

export interface BackupStatus {
  changesSinceBackup: number
  lastBackupAt: string | null
  reminderDue: boolean
  threshold: number
}
