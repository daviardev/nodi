/** Diagnóstico exportable para reportar bugs sin incluir el contenido de los datos. */

export const APP_VERSION = '1.0.0'

export interface DiagnosticsInput {
  version: string
  generatedAt?: string
  language: string
  themePreference: string
  resolvedTheme: string
  userAgent: string
  online: boolean
  summary: {
    nodes: number
    templates: number
    versions: number
    requests: number
    environments: number
    apis: number
    endpoints: number
    usedBytes: number
    limitBytes: number | null
  }
  breakdown: {
    nodes: number
    templates: number
    versions: number
    requests: number
    environments: number
    apis: number
    settings: number
  }
  backup: { changesSinceBackup: number; lastBackupAt: string | null }
}

export interface DiagnosticsReport extends DiagnosticsInput {
  generatedAt: string
  app: 'Nodi'
  encrypted: false
}

export function buildDiagnostics(input: DiagnosticsInput): DiagnosticsReport {
  return {
    ...input,
    app: 'Nodi',
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    encrypted: false
  }
}
