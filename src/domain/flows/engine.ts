import { isPlainObject } from '@/domain/node/value'
import type { DataValue } from '@/domain/node/types'
import { FlowRuntimeError, FLOW_ERROR_CODES } from './errors'
import {
  compareFieldValue,
  compareValues,
  resolveValue,
  type ExpressionContext
} from './expressions'
import { DEFAULT_RUN_LIMITS } from './limits'
import { stepConfigSchemas } from './schema'
import {
  FLOW_RESPONSE_FORMATS,
  type ConditionConfig,
  type DataCreateConfig,
  type DataDeleteConfig,
  type DataReadConfig,
  type DataUpdateConfig,
  type FilterOp,
  type FlowResponseFormat,
  type FlowStep,
  type HttpRequestConfig,
  type LoopConfig,
  type ResponseStepConfig,
  type RunContext,
  type RunResult,
  type StepResult,
  type TraceEntry,
  type AggregateOp,
  type DataAggregateConfig,
  type DataCountConfig,
  type TextCaseConfig,
  type TextJoinConfig,
  type TextReplaceConfig,
  type TextSplitConfig,
  type TransformFilterConfig,
  type TransformFindConfig,
  type TransformJsonParseConfig,
  type TransformMapConfig,
  type TransformMergeConfig,
  type TransformPickConfig,
  type TransformSetConfig,
  type TransformSortConfig
} from './types'

function textValue(value: unknown, label: string): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, `${label} necesita un texto.`)
}

type StepOutcome =
  | { kind: 'ok'; output: unknown }
  | { kind: 'error'; code: string; message: string }
  | {
      kind: 'response'
      status: number
      headers: Record<string, string>
      body: unknown
      format: FlowResponseFormat
    }

interface EngineState {
  context: RunContext
  steps: Record<string, StepResult>
  expr: ExpressionContext
  trace: TraceEntry[]
  logs: string[]
  startedAt: number
  stepCount: number
  httpCount: number
}

function utf8Size(text: string): number {
  return new TextEncoder().encode(text).length
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Error inesperado en el paso.'
}

function toRuntimeError(error: unknown): FlowRuntimeError {
  if (error instanceof FlowRuntimeError) return error
  return new FlowRuntimeError(FLOW_ERROR_CODES.stepError, errorMessage(error))
}

function issueMessage(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return error.issues
    .map((issue) => {
      const where = issue.path.map(String).join('.')
      return where.length > 0 ? `${where}: ${issue.message}` : issue.message
    })
    .join('; ')
}

function toErrorOutcome(error: unknown): StepOutcome {
  const runtime = toRuntimeError(error)
  return { kind: 'error', code: runtime.code, message: runtime.message }
}

function formatStringValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function toStringRecord(value: Record<string, unknown> | undefined): Record<string, string> {
  const result: Record<string, string> = {}
  if (!value) return result
  for (const key of Object.keys(value)) {
    const raw = value[key]
    if (raw === null || raw === undefined) continue
    result[key] = formatStringValue(raw)
  }
  return result
}

function hasHeaderCaseInsensitive(headers: Record<string, string>, name: string): boolean {
  return Object.keys(headers).some((key) => key.toLowerCase() === name.toLowerCase())
}

function appendQuery(url: string, query: Record<string, unknown> | undefined): string {
  if (!query || Object.keys(query).length === 0) return url
  const relative = url.startsWith('/')
  let parsed: URL
  try {
    parsed = relative ? new URL(url, 'http://nodi.local') : new URL(url)
  } catch {
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidConfig,
      'La URL de http.request no es válida.'
    )
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidConfig,
      'La URL de http.request debe ser http:// o https://.'
    )
  }
  for (const key of Object.keys(query)) {
    const raw = query[key]
    if (raw === null || raw === undefined) continue
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (item !== null && item !== undefined)
          parsed.searchParams.append(key, formatStringValue(item))
      }
    } else {
      parsed.searchParams.append(key, formatStringValue(raw))
    }
  }
  return relative ? `${parsed.pathname}${parsed.search}` : parsed.toString()
}

function headersToRecord(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {}
  headers.forEach((value, key) => {
    record[key.toLowerCase()] = value
  })
  return record
}

function parseHttpBody(contentType: string | null, text: string): unknown {
  const trimmed = text.trim()
  if (trimmed.length === 0) return null
  const type = (contentType ?? '').toLowerCase()
  if (type.includes('json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(text) as unknown
    } catch {
      return text
    }
  }
  return text
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(
        new FlowRuntimeError(
          FLOW_ERROR_CODES.httpTimeout,
          `La petición HTTP superó el tiempo máximo de ${timeoutMs} ms.`
        )
      )
    }, timeoutMs)
  })

  try {
    return await Promise.race([fetchImpl(url, { ...init, signal: controller.signal }), timeout])
  } catch (error) {
    if (error instanceof FlowRuntimeError) throw error
    if (controller.signal.aborted) {
      throw new FlowRuntimeError(
        FLOW_ERROR_CODES.httpTimeout,
        `La petición HTTP superó el tiempo máximo de ${timeoutMs} ms.`
      )
    }
    throw new FlowRuntimeError(FLOW_ERROR_CODES.httpError, errorMessage(error))
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

function fieldValue(item: unknown, field: string | undefined): unknown {
  if (field === undefined) return item
  if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
    const record = item as Record<string, unknown>
    return Object.prototype.hasOwnProperty.call(record, field) ? record[field] : undefined
  }
  return undefined
}

function compareSortValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a === b) return 0
  if (a === undefined || a === null) return -1
  if (b === undefined || b === null) return 1
  const aText = typeof a === 'string' ? a : JSON.stringify(a)
  const bText = typeof b === 'string' ? b : JSON.stringify(b)
  if (aText === bText) return 0
  return aText < bText ? -1 : 1
}

function previewOutput(value: unknown): unknown {
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return value
  if (typeof value === 'string') {
    return value.length > 120 ? `${value.slice(0, 120)}…` : value
  }
  try {
    const text = JSON.stringify(value)
    if (text === undefined) return String(value)
    return text.length > 200 ? `${text.slice(0, 200)}…` : value
  } catch {
    return String(value)
  }
}

function resolveConfig<T>(step: FlowStep, warnings: string[], expr: ExpressionContext): T {
  const schema = stepConfigSchemas[step.type]
  const parsed = schema.safeParse(step.config)
  if (!parsed.success) {
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidConfig,
      `Configuración no válida en «${step.name || step.id}»: ${issueMessage(parsed.error)}`
    )
  }

  if (step.type === 'condition') {
    const raw = parsed.data as unknown as ConditionConfig
    const left = resolveValue(raw.left, expr)
    const right = resolveValue(raw.right, expr)
    warnings.push(...left.warnings, ...right.warnings)
    return {
      ...raw,
      left: left.value,
      right: right.value
    } as unknown as T
  }

  if (step.type === 'loop') {
    const raw = parsed.data as unknown as LoopConfig
    const items = resolveValue(raw.items, expr)
    warnings.push(...items.warnings)
    return { ...raw, items: items.value } as unknown as T
  }

  if (step.type === 'transform.map') {
    const raw = parsed.data as unknown as TransformMapConfig
    const items = resolveValue(raw.array, expr)
    warnings.push(...items.warnings)
    return { ...raw, array: items.value } as unknown as T
  }

  const resolved = resolveValue(parsed.data, expr)
  warnings.push(...resolved.warnings)
  return resolved.value as T
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidConfig,
      `El campo «${field}» debe ser texto.`
    )
  }
  return value
}

async function executeStep(
  state: EngineState,
  step: FlowStep,
  warnings: string[],
  expr: ExpressionContext
): Promise<StepOutcome> {
  const { context } = state

  switch (step.type) {
    case 'http.request': {
      const limits = context.limits
      if (state.httpCount >= limits.maxHttpCalls) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.httpLimit,
          `El flujo superó el límite de ${limits.maxHttpCalls} llamadas HTTP.`
        )
      }
      const config = resolveConfig<HttpRequestConfig>(step, warnings, expr)
      if (typeof config.method !== 'string' || config.method.trim().length === 0) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'http.request necesita method.')
      }
      const url = appendQuery(requireString(config.url, 'url'), config.query)
      const method = config.method.trim().toUpperCase()
      const headers = toStringRecord(config.headers)
      const allowsBody = method !== 'GET' && method !== 'HEAD'
      let body: string | undefined
      if (allowsBody && config.body !== undefined && config.body !== null) {
        if (typeof config.body === 'string') {
          body = config.body
        } else if (isPlainObject(config.body) || Array.isArray(config.body)) {
          body = JSON.stringify(config.body)
          if (!hasHeaderCaseInsensitive(headers, 'content-type')) {
            headers['Content-Type'] = 'application/json'
          }
        } else {
          body = String(config.body)
        }
      }

      state.httpCount += 1
      const started = context.now().getTime()
      const timeoutMs = config.timeoutMs ?? limits.httpTimeoutMs
      const response = await fetchWithTimeout(
        context.fetch,
        url,
        { method, headers, body },
        timeoutMs
      )
      let text: string
      try {
        text = await response.text()
      } catch {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.httpError, 'No se pudo leer la respuesta HTTP.')
      }
      if (utf8Size(text) > limits.maxResponseBytes) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.responseTooLarge,
          `La respuesta HTTP supera el máximo de ${limits.maxResponseBytes} bytes.`
        )
      }
      if (config.failOnHttpError && !response.ok) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.httpError,
          `La petición HTTP respondió ${response.status} ${response.statusText}`.trim()
        )
      }
      const durationMs = Math.max(0, context.now().getTime() - started)
      return {
        kind: 'ok',
        output: {
          status: response.status,
          headers: headersToRecord(response.headers),
          body: parseHttpBody(response.headers.get('content-type'), text),
          durationMs
        }
      }
    }

    case 'data.read': {
      const config = resolveConfig<DataReadConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      return {
        kind: 'ok',
        output: await context.data.read({ ...config, nodeId })
      }
    }

    case 'data.create': {
      const config = resolveConfig<DataCreateConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      if (!isPlainObject(config.record)) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'data.create necesita record.')
      }
      return {
        kind: 'ok',
        output: await context.data.create({ ...config, nodeId })
      }
    }

    case 'data.update': {
      const config = resolveConfig<DataUpdateConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      if (!isPlainObject(config.patch)) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'data.update necesita patch.')
      }
      return {
        kind: 'ok',
        output: await context.data.update({ ...config, nodeId })
      }
    }

    case 'data.delete': {
      const config = resolveConfig<DataDeleteConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      return {
        kind: 'ok',
        output: await context.data.delete({ ...config, nodeId })
      }
    }

    case 'data.count': {
      const config = resolveConfig<DataCountConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      const value = await context.data.read({ nodeId, path: config.path })
      let count = 0
      if (Array.isArray(value)) count = value.length
      else if (isPlainObject(value)) count = Object.keys(value).length
      else if (value !== null && value !== undefined) count = 1
      return { kind: 'ok', output: count }
    }

    case 'data.aggregate': {
      const config = resolveConfig<DataAggregateConfig>(step, warnings, expr)
      const nodeId = requireString(config.nodeId, 'nodeId')
      const value = await context.data.read({ nodeId, path: config.path })
      const op: AggregateOp = config.op
      const entries = Array.isArray(value)
        ? value
        : isPlainObject(value)
          ? Object.values(value)
          : value === null || value === undefined
            ? []
            : [value]
      if (op === 'count') return { kind: 'ok', output: entries.length }
      const numbers: number[] = []
      for (const entry of entries) {
        const raw = fieldValue(entry, config.field)
        if (raw === undefined || raw === null || raw === '') continue
        const numeric = typeof raw === 'number' ? raw : Number(raw)
        if (Number.isFinite(numeric)) numbers.push(numeric)
      }
      if (numbers.length === 0) {
        return { kind: 'ok', output: op === 'sum' ? 0 : null }
      }
      if (op === 'sum') return { kind: 'ok', output: numbers.reduce((a, b) => a + b, 0) }
      if (op === 'avg') {
        return {
          kind: 'ok',
          output: numbers.reduce((a, b) => a + b, 0) / numbers.length
        }
      }
      if (op === 'min') return { kind: 'ok', output: Math.min(...numbers) }
      return { kind: 'ok', output: Math.max(...numbers) }
    }

    case 'transform.pick': {
      const config = resolveConfig<TransformPickConfig>(step, warnings, expr)
      if (!isPlainObject(config.source)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'transform.pick necesita un objeto en source.'
        )
      }
      const output: Record<string, unknown> = {}
      for (const key of config.keys) {
        if (Object.prototype.hasOwnProperty.call(config.source, key)) {
          output[key] = config.source[key]
        }
      }
      return { kind: 'ok', output }
    }

    case 'transform.omit': {
      const config = resolveConfig<TransformPickConfig>(step, warnings, expr)
      if (!isPlainObject(config.source)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'transform.omit necesita un objeto en source.'
        )
      }
      const excluded = new Set(config.keys)
      const output: Record<string, unknown> = {}
      for (const key of Object.keys(config.source)) {
        if (!excluded.has(key)) output[key] = config.source[key]
      }
      return { kind: 'ok', output }
    }

    case 'transform.merge': {
      const config = resolveConfig<TransformMergeConfig>(step, warnings, expr)
      if (!Array.isArray(config.items) || !config.items.every((item) => isPlainObject(item))) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'transform.merge necesita un arreglo de objetos en items.'
        )
      }
      const output: Record<string, unknown> = {}
      for (const item of config.items as Array<Record<string, unknown>>) {
        for (const key of Object.keys(item)) output[key] = item[key]
      }
      return { kind: 'ok', output }
    }

    case 'transform.jsonParse': {
      const config = resolveConfig<TransformJsonParseConfig>(step, warnings, expr)
      if (typeof config.value !== 'string') {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'transform.jsonParse necesita un texto JSON.'
        )
      }
      try {
        return { kind: 'ok', output: JSON.parse(config.value) as unknown }
      } catch {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'El texto de transform.jsonParse no es un JSON válido.'
        )
      }
    }

    case 'text.case': {
      const config = resolveConfig<TextCaseConfig>(step, warnings, expr)
      const text = textValue(config.value, 'text.case')
      const output =
        config.mode === 'upper'
          ? text.toUpperCase()
          : config.mode === 'lower'
            ? text.toLowerCase()
            : text.trim()
      return { kind: 'ok', output }
    }

    case 'text.replace': {
      const config = resolveConfig<TextReplaceConfig>(step, warnings, expr)
      const text = textValue(config.value, 'text.replace')
      if (config.search.length === 0) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'text.replace necesita un texto en search.'
        )
      }
      const output =
        config.all === false
          ? text.replace(config.search, config.replacement)
          : text.split(config.search).join(config.replacement)
      return { kind: 'ok', output }
    }

    case 'text.split': {
      const config = resolveConfig<TextSplitConfig>(step, warnings, expr)
      const text = textValue(config.value, 'text.split')
      return { kind: 'ok', output: text.split(config.separator) }
    }

    case 'text.join': {
      const config = resolveConfig<TextJoinConfig>(step, warnings, expr)
      if (!Array.isArray(config.array)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'text.join necesita un arreglo en array.'
        )
      }
      return {
        kind: 'ok',
        output: config.array
          .map((item) => (item === null || item === undefined ? '' : String(item)))
          .join(config.separator)
      }
    }

    case 'transform.set': {
      const config = resolveConfig<TransformSetConfig>(step, warnings, expr)
      if (!isPlainObject(config.map)) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'transform.set necesita map.')
      }
      return { kind: 'ok', output: config.map }
    }

    case 'transform.filter': {
      const config = resolveConfig<TransformFilterConfig>(step, warnings, expr)
      if (!Array.isArray(config.array)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'transform.filter necesita un arreglo en array.'
        )
      }
      const op = config.op as FilterOp
      const result = config.array.filter((item) =>
        compareFieldValue(item, config.field, op, config.value)
      )
      return { kind: 'ok', output: result }
    }

    case 'transform.sort': {
      const config = resolveConfig<TransformSortConfig>(step, warnings, expr)
      if (!Array.isArray(config.array)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'transform.sort necesita un arreglo en array.'
        )
      }
      if (typeof config.field !== 'string' || config.field.length === 0) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'transform.sort necesita field.')
      }
      const dir = config.dir === 'desc' ? -1 : 1
      const sorted = [...config.array].sort(
        (a, b) => compareSortValues(fieldValue(a, config.field), fieldValue(b, config.field)) * dir
      )
      return { kind: 'ok', output: sorted }
    }

    case 'transform.find': {
      const config = resolveConfig<TransformFindConfig>(step, warnings, expr)
      if (!Array.isArray(config.array)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'transform.find necesita un arreglo en array.'
        )
      }
      const op = config.op as FilterOp
      const found = config.array.find((item) =>
        compareFieldValue(item, config.field, op, config.value)
      )
      return { kind: 'ok', output: found === undefined ? null : found }
    }

    case 'transform.map': {
      const config = resolveConfig<TransformMapConfig>(step, warnings, expr)
      if (!Array.isArray(config.array)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'transform.map necesita un arreglo en array.'
        )
      }
      if (!isPlainObject(config.map)) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidConfig, 'transform.map necesita map.')
      }
      const limit = context.limits.maxLoopIterations
      if (config.array.length > limit) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.loopLimit,
          `transform.map supera el máximo de ${limit} elementos.`
        )
      }
      const parentLoop = expr.loop ?? {}
      const results: unknown[] = []
      for (let index = 0; index < config.array.length; index += 1) {
        const item = config.array[index]
        const iterationExpr: ExpressionContext = {
          ...expr,
          loop: { ...parentLoop, item, index }
        }
        const resolved = resolveValue(config.map, iterationExpr)
        warnings.push(...resolved.warnings)
        results.push(resolved.value)
      }
      return { kind: 'ok', output: results }
    }

    case 'loop': {
      const config = resolveConfig<LoopConfig>(step, warnings, expr)
      if (!Array.isArray(config.items)) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'loop necesita un arreglo en items.'
        )
      }
      const limits = context.limits
      const maxIterations = Math.min(
        config.maxIterations ?? limits.maxLoopIterations,
        limits.maxLoopIterations
      )
      if (config.items.length > maxIterations) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.loopLimit,
          `El bucle supera el máximo de ${maxIterations} iteraciones.`
        )
      }
      const itemName = config.itemName?.trim() || 'item'
      const indexName = config.indexName?.trim() || 'index'
      const parentLoop = expr.loop ?? {}
      const results: unknown[] = []
      for (let index = 0; index < config.items.length; index += 1) {
        if (context.now().getTime() - state.startedAt > limits.totalTimeoutMs) {
          return {
            kind: 'error',
            code: FLOW_ERROR_CODES.timeout,
            message: `El flujo superó el tiempo máximo de ${limits.totalTimeoutMs} ms.`
          }
        }
        const item = config.items[index]
        const iterationLoop: Record<string, unknown> = {
          ...parentLoop,
          item,
          index,
          [itemName]: item,
          [indexName]: index
        }
        const iterationExpr: ExpressionContext = { ...expr, loop: iterationLoop }
        const result = await executeList(state, config.steps, iterationExpr)
        if (result.kind === 'error' || result.kind === 'response') return result
        results.push(result.output)
      }
      return { kind: 'ok', output: results }
    }

    case 'condition': {
      const config = resolveConfig<ConditionConfig>(step, warnings, expr)
      const op = config.op as FilterOp
      const passes = compareValues(config.left, op, config.right)
      const branch = passes ? config.then : (config.else ?? [])
      const result = await executeList(state, branch, expr)
      if (result.kind === 'error' || result.kind === 'response') return result
      return { kind: 'ok', output: result.output }
    }

    case 'response': {
      const config = resolveConfig<ResponseStepConfig>(step, warnings, expr)
      if (
        typeof config.status !== 'number' ||
        !Number.isInteger(config.status) ||
        config.status < 100 ||
        config.status > 599
      ) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'response necesita un status entre 100 y 599.'
        )
      }
      if (
        typeof config.format !== 'string' ||
        !(FLOW_RESPONSE_FORMATS as readonly string[]).includes(config.format)
      ) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidConfig,
          'response necesita un format válido.'
        )
      }
      const headers = isPlainObject(config.headers) ? toStringRecord(config.headers) : {}
      return {
        kind: 'response',
        status: config.status,
        headers,
        body: config.body === undefined ? null : config.body,
        format: config.format as FlowResponseFormat
      }
    }

    default: {
      const unreachable: never = step.type
      throw new FlowRuntimeError(
        FLOW_ERROR_CODES.stepError,
        `Tipo de paso desconocido: ${String(unreachable)}`
      )
    }
  }
}

async function executeList(
  state: EngineState,
  list: FlowStep[],
  expr: ExpressionContext
): Promise<StepOutcome> {
  const limits = state.context.limits
  let last: StepOutcome = { kind: 'ok', output: null }

  for (const step of list) {
    if (state.context.now().getTime() - state.startedAt > limits.totalTimeoutMs) {
      return {
        kind: 'error',
        code: FLOW_ERROR_CODES.timeout,
        message: `El flujo superó el tiempo máximo de ${limits.totalTimeoutMs} ms.`
      }
    }
    if (state.stepCount >= limits.maxSteps) {
      return {
        kind: 'error',
        code: FLOW_ERROR_CODES.stepsLimit,
        message: `El flujo superó el límite de ${limits.maxSteps} pasos.`
      }
    }

    state.stepCount += 1
    const started = state.context.now().getTime()
    const warnings: string[] = []
    let outcome: StepOutcome
    try {
      outcome = await executeStep(state, step, warnings, expr)
    } catch (error) {
      outcome = toErrorOutcome(error)
    }
    const durationMs = Math.max(0, state.context.now().getTime() - started)

    if (state.context.now().getTime() - state.startedAt > limits.totalTimeoutMs) {
      outcome = {
        kind: 'error',
        code: FLOW_ERROR_CODES.timeout,
        message: `El flujo superó el tiempo máximo de ${limits.totalTimeoutMs} ms.`
      }
    }

    const base = { stepId: step.id, name: step.name, type: step.type, durationMs }

    if (outcome.kind === 'response') {
      state.steps[step.id] = { ok: true, output: outcome.body, durationMs }
      state.trace.push({
        ...base,
        ok: true,
        outputPreview: previewOutput(outcome.body),
        ...(warnings.length > 0 ? { warnings } : {})
      })
      return outcome
    }

    if (outcome.kind === 'ok') {
      state.steps[step.id] = { ok: true, output: outcome.output, durationMs }
      state.trace.push({
        ...base,
        ok: true,
        outputPreview: previewOutput(outcome.output),
        ...(warnings.length > 0 ? { warnings } : {})
      })
      last = outcome
      continue
    }

    state.steps[step.id] = {
      ok: false,
      error: { code: outcome.code, message: outcome.message },
      durationMs
    }
    state.trace.push({
      ...base,
      ok: false,
      error: `${outcome.code}: ${outcome.message}`,
      ...(warnings.length > 0 ? { warnings } : {})
    })
    state.logs.push(`${step.name || step.id}: ${outcome.code} — ${outcome.message}`)

    if (step.continueOnError) continue
    return outcome
  }

  return last
}

/**
 * Ejecuta un flujo con el contexto inyectado (motor isomorfo y determinista:
 * sin `Date`, `crypto`, `fetch` global ni `process.env`).
 */
export async function runFlow(
  stepsDefinition: FlowStep[],
  context: RunContext
): Promise<RunResult> {
  const steps: Record<string, StepResult> = {}
  context.steps = steps
  context.limits = context.limits ?? DEFAULT_RUN_LIMITS

  const state: EngineState = {
    context,
    steps,
    expr: { request: context.request, steps, secrets: context.secrets },
    trace: [],
    logs: [],
    startedAt: context.now().getTime(),
    stepCount: 0,
    httpCount: 0
  }

  const outcome = await executeList(state, stepsDefinition, state.expr)

  if (outcome.kind === 'response') {
    return {
      status: outcome.status,
      headers: outcome.headers,
      body: outcome.body,
      format: outcome.format,
      trace: state.trace,
      logs: state.logs
    }
  }

  if (outcome.kind === 'error') {
    const status =
      outcome.code === FLOW_ERROR_CODES.timeout || outcome.code === FLOW_ERROR_CODES.httpTimeout
        ? 504
        : 500
    state.logs.push(`Flujo detenido: ${outcome.code} — ${outcome.message}`)
    return {
      status,
      headers: {},
      body: { error: { code: outcome.code, message: outcome.message } },
      format: 'json',
      trace: state.trace,
      logs: state.logs
    }
  }

  state.logs.push('El flujo terminó sin paso response; se devuelve la última salida.')
  return {
    status: 200,
    headers: {},
    body: { ok: true, data: outcome.output as DataValue | null },
    format: 'json',
    trace: state.trace,
    logs: state.logs
  }
}
