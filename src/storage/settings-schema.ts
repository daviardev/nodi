import { z } from 'zod'
import { FORMAT_IDS } from '@/domain/node/types'
import {
  DEFAULT_WORKSPACE_SETTINGS,
  EDITOR_VIEW_IDS,
  LANGUAGES,
  THEME_PREFERENCES,
  type WorkspaceSettings
} from './settings'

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
