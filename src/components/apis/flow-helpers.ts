import type { FlowStep, StepType } from '@/domain/flows/types'
import { extractTemplateExpressions } from '@/domain/flows/expressions'
import { flattenFlowSteps } from '@/domain/flows/validate'
import type { Path } from '@/domain/node/types'
import { es } from '@/i18n/es'

const copy = es.app.apis.flow

export const STEP_GROUPS: Array<{
  id: 'data' | 'transform' | 'logic' | 'http' | 'response'
  label: string
  types: StepType[]
}> = [
  {
    id: 'data',
    label: copy.groups.data,
    types: ['data.read', 'data.create', 'data.update', 'data.delete']
  },
  {
    id: 'transform',
    label: copy.groups.transform,
    types: ['transform.set', 'transform.filter', 'transform.sort']
  },
  { id: 'logic', label: copy.groups.logic, types: ['loop', 'condition'] },
  { id: 'http', label: copy.groups.http, types: ['http.request'] },
  { id: 'response', label: copy.groups.response, types: ['response'] }
]

const ID_BASE: Record<StepType, string> = {
  'data.read': 'leer',
  'data.create': 'crear',
  'data.update': 'actualizar',
  'data.delete': 'borrar',
  'transform.set': 'armar',
  'transform.filter': 'filtrar',
  'transform.sort': 'ordenar',
  loop: 'bucle',
  condition: 'condicion',
  'http.request': 'http',
  response: 'responder'
}

function collectIds(steps: FlowStep[]): Set<string> {
  return new Set(flattenFlowSteps(steps).map((step) => step.id))
}

export function nextStepId(type: StepType, allSteps: FlowStep[]): string {
  const ids = collectIds(allSteps)
  const base = ID_BASE[type]
  if (!ids.has(base)) return base
  let counter = 2
  while (ids.has(`${base}_${counter}`)) counter += 1
  return `${base}_${counter}`
}

export function createDefaultStep(type: StepType, allSteps: FlowStep[] = []): FlowStep {
  const id = nextStepId(type, allSteps)
  const name = copy.stepTypes[type]
  switch (type) {
    case 'data.read':
      return { id, type, name, config: { nodeId: '' } }
    case 'data.create':
      return { id, type, name, config: { nodeId: '', record: {} } }
    case 'data.update':
      return {
        id,
        type,
        name,
        config: { nodeId: '', id: '{{request.params.id}}', patch: {} }
      }
    case 'data.delete':
      return {
        id,
        type,
        name,
        config: { nodeId: '', id: '{{request.params.id}}' }
      }
    case 'transform.set':
      return { id, type, name, config: { map: {} } }
    case 'transform.filter':
      return { id, type, name, config: { array: '', op: 'eq' } }
    case 'transform.sort':
      return { id, type, name, config: { array: '', field: '', dir: 'asc' } }
    case 'loop':
      return {
        id,
        type,
        name,
        config: { items: '', itemName: 'item', indexName: 'index', steps: [] }
      }
    case 'condition':
      return { id, type, name, config: { left: '', op: 'eq', then: [] } }
    case 'http.request':
      return { id, type, name, config: { method: 'GET', url: '' } }
    case 'response':
      return { id, type, name, config: { status: 200, body: null, format: 'json' } }
  }
}

export function formatPathInput(path: Path | undefined): string {
  if (!path || path.length === 0) return ''
  return path.map(String).join('.')
}

export function parsePathInput(text: string): Path | undefined {
  const clean = text
    .trim()
    .replace(/\[(\d+)\]/g, '.$1')
    .replace(/^\.+|\.+$/g, '')
  if (clean.length === 0) return undefined
  const segments: Path = []
  for (const part of clean.split('.')) {
    const segment = part.trim()
    if (segment.length === 0) continue
    segments.push(/^\d+$/.test(segment) ? Number(segment) : segment)
  }
  return segments.length > 0 ? segments : undefined
}

export function valueToJson(value: unknown): string {
  if (value === undefined) return ''
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return ''
  }
}

export type JsonParseOutcome = { ok: true; value: unknown } | { ok: false }

export function parseJsonDraft(text: string): JsonParseOutcome {
  try {
    return { ok: true, value: JSON.parse(text) as unknown }
  } catch {
    return { ok: false }
  }
}

export function extractStepVariables(step: FlowStep): string[] {
  const found: string[] = []
  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      found.push(...extractTemplateExpressions(value))
      return
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item)
      return
    }
    if (typeof value === 'object' && value !== null) {
      for (const item of Object.values(value as Record<string, unknown>)) visit(item)
    }
  }
  const config = { ...step.config }
  delete config.then
  delete config.else
  if (step.type === 'loop') delete config.steps
  visit(config)
  return [...new Set(found.map((item) => item.trim()))]
}

function stringOrEmpty(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}

export function describeStep(step: FlowStep, nodes: Array<{ id: string; name: string }>): string {
  const config = step.config
  switch (step.type) {
    case 'data.read': {
      const node = nodes.find((item) => item.id === config.nodeId)
      const target =
        typeof config.nodeId === 'string' && config.nodeId ? (node?.name ?? config.nodeId) : '—'
      const filter = config.filter as { field?: string; op?: string } | undefined
      return filter?.field ? `${target} · ${filter.field} ${filter.op ?? ''}` : target
    }
    case 'data.create':
    case 'data.update':
    case 'data.delete': {
      const node = nodes.find((item) => item.id === config.nodeId)
      return typeof config.nodeId === 'string' && config.nodeId
        ? (node?.name ?? config.nodeId)
        : '—'
    }
    case 'transform.set': {
      const keys = Object.keys((config.map as Record<string, unknown>) ?? {})
      return keys.length > 0 ? keys.slice(0, 4).join(', ') : '—'
    }
    case 'transform.filter':
      return `${stringOrEmpty(config.field) || 'elemento'} ${stringOrEmpty(config.op) || 'eq'} ${stringOrEmpty(config.value)}`.trim()
    case 'transform.sort':
      return `${stringOrEmpty(config.field) || '—'} · ${stringOrEmpty(config.dir) || 'asc'}`
    case 'loop': {
      const count = Array.isArray(config.steps) ? config.steps.length : 0
      return `${stringOrEmpty(config.items) || '—'} · ${count} pasos`
    }
    case 'condition':
      return `${stringOrEmpty(config.left) || '—'} ${stringOrEmpty(config.op) || 'eq'} ${stringOrEmpty(config.right)}`.trim()
    case 'http.request':
      return `${stringOrEmpty(config.method) || 'GET'} ${stringOrEmpty(config.url) || '—'}`
    case 'response':
      return `${stringOrEmpty(config.status) || '200'} · ${stringOrEmpty(config.format) || 'json'}`
    default:
      return ''
  }
}
