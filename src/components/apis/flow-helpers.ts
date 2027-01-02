import type { FlowStep, StepType } from '@/domain/flows/types'
import { extractTemplateExpressions } from '@/domain/flows/expressions'
import { flattenFlowSteps } from '@/domain/flows/validate'
import type { Path } from '@/domain/node/types'
import { es } from '@/i18n/app-es'

const copy = es.app.apis.flow

export function getStepGroups(): Array<{
  id: 'data' | 'transform' | 'text' | 'logic' | 'http' | 'response'
  label: string
  types: StepType[]
}> {
  return [
    {
      id: 'data',
      label: copy.groups.data,
      types: [
        'data.read',
        'data.create',
        'data.update',
        'data.delete',
        'data.count',
        'data.aggregate'
      ]
    },
    {
      id: 'transform',
      label: copy.groups.transform,
      types: [
        'transform.set',
        'transform.filter',
        'transform.sort',
        'transform.find',
        'transform.map',
        'transform.pick',
        'transform.omit',
        'transform.merge',
        'transform.jsonParse'
      ]
    },
    {
      id: 'text',
      label: copy.groups.text,
      types: ['text.case', 'text.replace', 'text.split', 'text.join']
    },
    { id: 'logic', label: copy.groups.logic, types: ['loop', 'condition'] },
    { id: 'http', label: copy.groups.http, types: ['http.request'] },
    { id: 'response', label: copy.groups.response, types: ['response'] }
  ]
}

const ID_BASE: Record<StepType, string> = {
  'data.read': 'leer',
  'data.create': 'crear',
  'data.update': 'actualizar',
  'data.delete': 'borrar',
  'data.count': 'contar',
  'data.aggregate': 'agregar',
  'transform.set': 'armar',
  'transform.filter': 'filtrar',
  'transform.sort': 'ordenar',
  'transform.find': 'buscar',
  'transform.map': 'mapear',
  'transform.pick': 'elegir',
  'transform.omit': 'omitir',
  'transform.merge': 'fusionar',
  'transform.jsonParse': 'json',
  'text.case': 'texto',
  'text.replace': 'reemplazar',
  'text.split': 'dividir',
  'text.join': 'unir',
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
    case 'data.count':
      return { id, type, name, config: { nodeId: '' } }
    case 'data.aggregate':
      return { id, type, name, config: { nodeId: '', op: 'sum' } }
    case 'transform.set':
      return { id, type, name, config: { map: {} } }
    case 'transform.filter':
    case 'transform.find':
      return { id, type, name, config: { array: '', op: 'eq' } }
    case 'transform.map':
      return { id, type, name, config: { array: '', map: {} } }
    case 'transform.sort':
      return { id, type, name, config: { array: '', field: '', dir: 'asc' } }
    case 'transform.pick':
    case 'transform.omit':
      return { id, type, name, config: { source: '', keys: [] } }
    case 'transform.merge':
      return { id, type, name, config: { items: '' } }
    case 'transform.jsonParse':
      return { id, type, name, config: { value: '' } }
    case 'text.case':
      return { id, type, name, config: { value: '', mode: 'upper' } }
    case 'text.replace':
      return { id, type, name, config: { value: '', search: '', replacement: '' } }
    case 'text.split':
      return { id, type, name, config: { value: '', separator: ',' } }
    case 'text.join':
      return { id, type, name, config: { array: '', separator: ', ' } }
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
    case 'data.aggregate': {
      const node = nodes.find((item) => item.id === config.nodeId)
      const target =
        typeof config.nodeId === 'string' && config.nodeId ? (node?.name ?? config.nodeId) : '—'
      const field = stringOrEmpty(config.field)
      return `${stringOrEmpty(config.op) || 'sum'}${field ? ` · ${field}` : ''} · ${target}`
    }
    case 'data.count':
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
    case 'transform.find':
      return `${stringOrEmpty(config.field) || 'elemento'} ${stringOrEmpty(config.op) || 'eq'} ${stringOrEmpty(config.value)}`.trim()
    case 'transform.map': {
      const keys = Object.keys((config.map as Record<string, unknown>) ?? {})
      return keys.length > 0
        ? `${keys.slice(0, 4).join(', ')} · ${stringOrEmpty(config.array) || '—'}`
        : '—'
    }
    case 'transform.sort':
      return `${stringOrEmpty(config.field) || '—'} · ${stringOrEmpty(config.dir) || 'asc'}`
    case 'transform.pick':
    case 'transform.omit': {
      const keys = Array.isArray(config.keys) ? config.keys.join(', ') : ''
      return keys || '—'
    }
    case 'transform.merge':
      return stringOrEmpty(config.items) || '—'
    case 'transform.jsonParse':
      return stringOrEmpty(config.value) || '—'
    case 'text.case':
      return `${stringOrEmpty(config.mode) || 'upper'} · ${stringOrEmpty(config.value) || '—'}`
    case 'text.replace':
      return `${stringOrEmpty(config.search) || '—'} → ${stringOrEmpty(config.replacement)}`
    case 'text.split':
      return `${stringOrEmpty(config.value) || '—'} · «${stringOrEmpty(config.separator)}»`
    case 'text.join':
      return `${stringOrEmpty(config.array) || '—'} · «${stringOrEmpty(config.separator)}»`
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

export type FlowTemplateId =
  'readFilter' | 'proxySet' | 'loopSet' | 'conditionBranches' | 'aggregateSet'

export const FLOW_TEMPLATES: Array<{ id: FlowTemplateId; label: string; description: string }> = [
  {
    id: 'readFilter',
    label: copy.templates.readFilter.label,
    description: copy.templates.readFilter.description
  },
  {
    id: 'proxySet',
    label: copy.templates.proxySet.label,
    description: copy.templates.proxySet.description
  },
  {
    id: 'loopSet',
    label: copy.templates.loopSet.label,
    description: copy.templates.loopSet.description
  },
  {
    id: 'conditionBranches',
    label: copy.templates.conditionBranches.label,
    description: copy.templates.conditionBranches.description
  },
  {
    id: 'aggregateSet',
    label: copy.templates.aggregateSet.label,
    description: copy.templates.aggregateSet.description
  }
]

/** Construye los pasos de una plantilla de flujo con ids únicos respecto a `allSteps`. */
export function createTemplateSteps(templateId: FlowTemplateId, allSteps: FlowStep[]): FlowStep[] {
  const created: FlowStep[] = []
  const next = (type: StepType): FlowStep => {
    const step = createDefaultStep(type, [...allSteps, ...created])
    created.push(step)
    return step
  }
  if (templateId === 'readFilter') {
    next('data.read')
    const filter = next('transform.filter')
    filter.config = { ...filter.config, array: '{{steps.leer.output}}' }
    return created
  }
  if (templateId === 'proxySet') {
    const http = next('http.request')
    http.config = { ...http.config, url: 'https://api.ejemplo.dev/items' }
    const set = next('transform.set')
    set.config = { map: { respuesta: '{{steps.http.output.body}}' } }
    return created
  }
  if (templateId === 'loopSet') {
    next('data.read')
    const loop = next('loop')
    const inner = createDefaultStep('transform.set', [...allSteps, ...created])
    inner.config = { map: { item: '{{loop.item}}', indice: '{{loop.index}}' } }
    loop.config = {
      ...loop.config,
      items: '{{steps.leer.output}}',
      steps: [inner]
    }
    return created
  }
  if (templateId === 'aggregateSet') {
    next('data.read')
    const aggregate = next('data.aggregate')
    aggregate.config = { ...aggregate.config, path: undefined, field: 'total', op: 'sum' }
    const set = next('transform.set')
    set.config = { map: { total: '{{steps.agregar.output}}' } }
    return created
  }
  const condition = next('condition')
  const thenStep = createDefaultStep('transform.set', [...allSteps, ...created])
  const elseStep = createDefaultStep('transform.set', [...allSteps, ...created, thenStep])
  thenStep.config = { map: { resultado: 'cumple' } }
  elseStep.config = { map: { resultado: 'no_cumple' } }
  condition.config = {
    ...condition.config,
    left: '{{request.query.tipo}}',
    right: 'vip',
    then: [thenStep],
    else: [elseStep]
  }
  return created
}
