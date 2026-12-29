import { z } from 'zod'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'

export const EDITOR_VIEW_IDS = ['tree', 'table', 'code'] as const
export type WorkspaceEditorView = (typeof EDITOR_VIEW_IDS)[number]

/** Preferencias del workspace guardadas en `nodi:v1.settings`. */
export interface WorkspaceSettings {
  defaultFormat: FormatId
  defaultEditorView: WorkspaceEditorView
  reduceMotion: boolean
}

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  defaultFormat: 'json',
  defaultEditorView: 'tree',
  reduceMotion: false
}

export const workspaceSettingsSchema: z.ZodType<WorkspaceSettings> = z.object({
  defaultFormat: z.enum(FORMAT_IDS).default('json'),
  defaultEditorView: z.enum(EDITOR_VIEW_IDS).default('tree'),
  reduceMotion: z.boolean().default(false)
})

/** Normaliza las preferencias guardadas; cualquier valor ausente/inválido vuelve al default. */
export function parseWorkspaceSettings(raw: unknown): WorkspaceSettings {
  const parsed = workspaceSettingsSchema.safeParse(raw)
  return parsed.success ? parsed.data : { ...DEFAULT_WORKSPACE_SETTINGS }
}

export interface LocalDataSummary {
  nodes: number
  requests: number
  environments: number
  apis: number
  endpoints: number
  usedBytes: number
  limitBytes: number
}

export type ClearDataScope = 'nodes' | 'playground' | 'apis' | 'all'
