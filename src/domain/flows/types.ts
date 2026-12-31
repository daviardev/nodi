import type { DataValue, Path } from '@/domain/node/types'

export const STEP_TYPES = [
  'http.request',
  'data.read',
  'data.create',
  'data.update',
  'data.delete',
  'data.count',
  'data.aggregate',
  'transform.set',
  'transform.filter',
  'transform.sort',
  'transform.find',
  'transform.map',
  'transform.pick',
  'transform.omit',
  'transform.merge',
  'transform.jsonParse',
  'text.case',
  'text.replace',
  'text.split',
  'text.join',
  'loop',
  'condition',
  'response'
] as const

export type StepType = (typeof STEP_TYPES)[number]

export const FILTER_OPS = [
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'contains',
  'exists',
  'empty'
] as const

export type FilterOp = (typeof FILTER_OPS)[number]

export const FLOW_RESPONSE_FORMATS = ['json', 'toml', 'xml', 'csv', 'text'] as const
export type FlowResponseFormat = (typeof FLOW_RESPONSE_FORMATS)[number]

export interface FlowStep {
  id: string
  type: StepType
  name: string
  config: Record<string, unknown>
  continueOnError?: boolean
  /** Posición de la tarjeta en el canvas libre del flujo. */
  position?: { x: number; y: number }
}

export interface FilterConfig {
  field: string
  op: FilterOp
  value?: unknown
}

export interface SortConfig {
  field: string
  dir: 'asc' | 'desc'
}

export interface HttpRequestConfig {
  method: string
  url: string
  headers?: Record<string, unknown>
  query?: Record<string, unknown>
  body?: unknown
  timeoutMs?: number
  failOnHttpError?: boolean
}

export interface DataReadConfig {
  nodeId: string
  path?: Path
  filter?: FilterConfig
  sort?: SortConfig
  limit?: number
  offset?: number
}

export interface DataCreateConfig {
  nodeId: string
  path?: Path
  record: Record<string, unknown>
  idField?: string
}

export interface DataUpdateConfig {
  nodeId: string
  path?: Path
  id: unknown
  patch: Record<string, unknown>
  idField?: string
}

export interface DataDeleteConfig {
  nodeId: string
  path?: Path
  id: unknown
  idField?: string
}

export interface DataCountConfig {
  nodeId: string
  path?: Path
}

export interface TransformSetConfig {
  map: Record<string, unknown>
}

export interface TransformFindConfig {
  array: unknown
  field?: string
  op: FilterOp
  value?: unknown
}

export interface TransformMapConfig {
  array: unknown
  map: Record<string, unknown>
}

export type AggregateOp = 'sum' | 'avg' | 'min' | 'max' | 'count'

export interface DataAggregateConfig {
  nodeId: string
  path?: Path
  field?: string
  op: AggregateOp
}

export interface TransformPickConfig {
  source: unknown
  keys: string[]
}

export interface TransformMergeConfig {
  items: unknown
}

export interface TransformJsonParseConfig {
  value: unknown
}

export type TextCaseMode = 'upper' | 'lower' | 'trim'

export interface TextCaseConfig {
  value: unknown
  mode: TextCaseMode
}

export interface TextReplaceConfig {
  value: unknown
  search: string
  replacement: string
  all?: boolean
}

export interface TextSplitConfig {
  value: unknown
  separator: string
}

export interface TextJoinConfig {
  array: unknown
  separator: string
}

export interface TransformFilterConfig {
  array: unknown
  field?: string
  op: FilterOp
  value?: unknown
}

export interface TransformSortConfig {
  array: unknown
  field: string
  dir: 'asc' | 'desc'
}

export interface LoopConfig {
  /** Expresión o valor que debe resolver a un arreglo. */
  items: unknown
  /** Nombre de la variable del elemento actual en `{{loop.<nombre>}}` (default `item`). */
  itemName?: string
  /** Nombre de la variable del índice actual en `{{loop.<nombre>}}` (default `index`). */
  indexName?: string
  steps: FlowStep[]
  /** Tope de iteraciones para este bucle (nunca supera `limits.maxLoopIterations`). */
  maxIterations?: number
}

export interface ConditionConfig {
  left: unknown
  op: FilterOp
  right?: unknown
  then: FlowStep[]
  else?: FlowStep[]
}

export interface ResponseStepConfig {
  status: number
  headers?: Record<string, unknown>
  body?: unknown
  format: FlowResponseFormat
}

/* ─── Runtime del flujo ───────────────────────────── */

export interface RunRequest {
  method: string
  path: string
  params: Record<string, string>
  query: Record<string, string>
  headers: Record<string, string>
  body: unknown
}

export interface StepOk {
  ok: true
  output: unknown
  durationMs: number
}

export interface StepErr {
  ok: false
  error: { code: string; message: string }
  durationMs: number
}

export type StepResult = StepOk | StepErr

export interface TraceEntry {
  stepId: string
  name: string
  type: StepType
  ok: boolean
  durationMs: number
  error?: string
  outputPreview?: unknown
  warnings?: string[]
}

export interface RunResult {
  status: number
  headers: Record<string, string>
  body: unknown
  format: FlowResponseFormat
  trace: TraceEntry[]
  logs: string[]
}

export interface DataReadInput {
  nodeId: string
  path?: Path
  filter?: FilterConfig
  sort?: SortConfig
  limit?: number
  offset?: number
}

export interface DataCreateInput {
  nodeId: string
  path?: Path
  record: Record<string, unknown>
  idField?: string
}

export interface DataUpdateInput {
  nodeId: string
  path?: Path
  id: unknown
  patch: Record<string, unknown>
  idField?: string
}

export interface DataDeleteInput {
  nodeId: string
  path?: Path
  id: unknown
  idField?: string
}

export interface DataStore {
  read(input: DataReadInput): Promise<DataValue>
  create(input: DataCreateInput): Promise<DataValue>
  update(input: DataUpdateInput): Promise<DataValue>
  delete(input: DataDeleteInput): Promise<DataValue>
}

export interface RunContext {
  request: RunRequest
  steps: Record<string, StepResult>
  data: DataStore
  secrets: Record<string, string>
  fetch: typeof fetch
  now: () => Date
  newId: () => string
  limits: import('./limits').RunLimits
}
