/** Tipos del runner local de pruebas para Playground y APIs. */

export const ASSERTION_KINDS = ['status', 'contains', 'jsonPath', 'header'] as const
export type AssertionKind = (typeof ASSERTION_KINDS)[number]

export interface RequestAssertion {
  id: string
  kind: AssertionKind
  /** Ruta JSON (para `jsonPath`) o nombre de cabecera (para `header`). */
  target?: string
  value?: string
  enabled: boolean
}

export interface RequestExtract {
  id: string
  name: string
  path: string
  enabled: boolean
}

export interface RunnerResponse {
  status: number
  bodyText: string
  headers: Record<string, string>
  durationMs: number
}

export interface AssertionResult {
  assertion: RequestAssertion
  passed: boolean
  detail: string
}

export interface RunItemResult {
  requestId: string
  name: string
  method: string
  url: string
  ok: boolean
  status: number | null
  durationMs: number
  error?: string
  assertions: AssertionResult[]
  extracts: Record<string, string>
}

export interface RunnerReport {
  startedAt: string
  finishedAt: string
  scope: string
  total: number
  passed: number
  failed: number
  items: RunItemResult[]
}
