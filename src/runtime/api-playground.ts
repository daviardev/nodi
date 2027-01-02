import {
  buildSamplePath,
  buildSampleRequest,
  matchEndpointRoute,
  matchPath,
  type ApiEndpoint,
  type ApiProject,
  type EndpointRequestData
} from '@/domain/api'
import type { FlowResponseFormat, TraceEntry } from '@/domain/flows/types'
import { serializeFormat } from '@/domain/formats'
import type { DataValue } from '@/domain/node/types'
import type { LocalStorageAdapter } from '@/storage/local'
import {
  MAX_RESPONSE_BODY_CHARS,
  type ExecutionResult,
  type LocalExecutionMeta,
  type PreparedRequest,
  type ResponseHeader
} from './request-runner'
import { runEndpointRequestLocal } from './api-local'

export interface LocalApiEntry {
  api: ApiProject
  endpoints: ApiEndpoint[]
}

export interface LocalEndpointTemplate {
  method: ApiEndpoint['method']
  url: string
  headers: Record<string, string>
  body: unknown
}

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No Content',
  301: 'Moved Permanently',
  302: 'Found',
  304: 'Not Modified',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout'
}

const CONTENT_TYPES: Record<string, string> = {
  json: 'application/json; charset=utf-8',
  toml: 'application/toml; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  text: 'text/plain; charset=utf-8'
}

function utf8Size(text: string): number {
  return new TextEncoder().encode(text).length
}

function defaultNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

/** Lista las APIs locales junto con sus endpoints para el Playground. */
export async function listLocalApis(adapter: LocalStorageAdapter): Promise<LocalApiEntry[]> {
  const apis = await adapter.listApis()
  const endpoints = await Promise.all(apis.map((api) => adapter.listEndpoints(api.id)))
  return apis.map((api, index) => ({ api, endpoints: endpoints[index] ?? [] }))
}

/** Construye una petición de ejemplo para cargar un endpoint local en el Playground. */
export function buildLocalEndpointRequest(
  api: ApiProject,
  endpoint: ApiEndpoint
): LocalEndpointTemplate {
  const sample = buildSampleRequest(endpoint.input)
  const concretePath = buildSamplePath(endpoint.path, sample.params)
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(sample.query)) query.append(key, value)
  const queryText = query.toString()
  const url = `/api/d/${api.slug}${concretePath}${queryText.length > 0 ? `?${queryText}` : ''}`
  const allowsBody = endpoint.method !== 'GET'
  return {
    method: endpoint.method,
    url,
    headers: { ...sample.headers },
    body: allowsBody && sample.body !== undefined && sample.body !== null ? sample.body : undefined
  }
}

function getHeader(headers: Record<string, string>, name: string): string | null {
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name.toLowerCase())
  return key ? (headers[key] ?? null) : null
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  return Object.keys(headers).some((item) => item.toLowerCase() === name.toLowerCase())
}

function parsePreparedBody(
  prepared: PreparedRequest
): { ok: true; value: unknown } | { ok: false; message: string } {
  if (prepared.body === undefined || prepared.body === '') return { ok: true, value: undefined }
  const contentType = (getHeader(prepared.headers, 'content-type') ?? '').toLowerCase()
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(prepared.body)
    const record: Record<string, string> = {}
    params.forEach((value, key) => {
      record[key] = value
    })
    return { ok: true, value: record }
  }
  const looksJson =
    contentType.includes('json') ||
    prepared.body.trim().startsWith('{') ||
    prepared.body.trim().startsWith('[')
  if (looksJson) {
    try {
      return { ok: true, value: JSON.parse(prepared.body) as unknown }
    } catch {
      return { ok: false, message: 'El cuerpo no es un JSON válido.' }
    }
  }
  return { ok: true, value: prepared.body }
}

function serializeRunBody(body: unknown, format: FlowResponseFormat): string {
  if (format === 'text') {
    if (typeof body === 'string') return body
    if (body === null || body === undefined) return ''
    if (typeof body === 'number' || typeof body === 'boolean') return String(body)
    try {
      return JSON.stringify(body, null, 2)
    } catch {
      return String(body)
    }
  }
  if (format === 'json') {
    if (body === undefined) return ''
    try {
      const text = JSON.stringify(body, null, 2)
      return text === undefined ? String(body) : text
    } catch {
      return String(body)
    }
  }
  const serialized = serializeFormat(format as 'toml' | 'xml' | 'csv', body as DataValue)
  if (serialized.ok) return serialized.text
  try {
    return JSON.stringify(body, null, 2)
  } catch {
    return String(body)
  }
}

function buildExecutionResult(input: {
  prepared: PreparedRequest
  status: number
  headers: Record<string, string>
  bodyText: string
  durationMs: number
  meta: LocalExecutionMeta
}): ExecutionResult {
  const { prepared, status, headers, meta } = input
  const fullText = input.bodyText
  const limit = MAX_RESPONSE_BODY_CHARS
  const truncated = fullText.length > limit
  const bodyText = truncated ? fullText.slice(0, limit) : fullText
  const bodyBytes = utf8Size(fullText)
  const responseHeaders: ResponseHeader[] = []
  const headersRecord: Record<string, string> = {}
  for (const [key, value] of Object.entries(headers)) {
    responseHeaders.push({ key: key.toLowerCase(), value })
    headersRecord[key.toLowerCase()] = value
  }
  return {
    status,
    statusText: STATUS_TEXT[status] ?? '',
    responseOk: status >= 200 && status < 300,
    headers: responseHeaders,
    headersRecord,
    bodyText,
    bodyBytes,
    truncated,
    contentType: headersRecord['content-type'] ?? null,
    durationMs: input.durationMs,
    url: prepared.url,
    method: prepared.method,
    local: meta
  }
}

function localErrorExecution(input: {
  prepared: PreparedRequest
  status: number
  code: string
  message: string
  meta: Omit<LocalExecutionMeta, 'trace' | 'logs'>
  durationMs: number
  logs?: string[]
}): ExecutionResult {
  const contentType = CONTENT_TYPES.json as string
  const bodyText = JSON.stringify({ error: { code: input.code, message: input.message } }, null, 2)
  return buildExecutionResult({
    prepared: input.prepared,
    status: input.status,
    headers: { 'content-type': contentType },
    bodyText,
    durationMs: input.durationMs,
    meta: { ...input.meta, trace: [], logs: input.logs ?? [input.message] }
  })
}

function isLocalApiUrl(url: URL, origin?: string): boolean {
  if (!url.pathname.startsWith('/api/d/')) return false
  const currentOrigin =
    origin ??
    (typeof globalThis.location !== 'undefined' && globalThis.location
      ? globalThis.location.origin
      : null)
  if (!currentOrigin) return true
  return url.origin === currentOrigin
}

export function isLocalApiCandidate(urlText: string, origin?: string): boolean {
  let url: URL
  try {
    url = new URL(urlText)
  } catch {
    return false
  }
  return isLocalApiUrl(url, origin)
}

export interface ResolveLocalApiOptions {
  adapter: LocalStorageAdapter
  /** Origen de la app; por defecto `location.origin` si existe. */
  origin?: string
  now?: () => number
}

/**
 * Si la petición preparada apunta a `/api/d/<slug>/...` en el mismo origen,
 * la resuelve contra las APIs locales y ejecuta el endpoint en el sandbox.
 * Devuelve `null` si la URL no es de una API local (debe seguirse con `fetch`).
 */
export async function resolveLocalApiCall(
  prepared: PreparedRequest,
  options: ResolveLocalApiOptions
): Promise<ExecutionResult | null> {
  let url: URL
  try {
    url = new URL(prepared.url)
  } catch {
    return null
  }
  if (!isLocalApiUrl(url, options.origin)) return null

  const now = options.now ?? defaultNow
  const started = now()
  const rest = url.pathname.slice('/api/d/'.length)
  const slashIndex = rest.indexOf('/')
  const rawSlug = slashIndex === -1 ? rest : rest.slice(0, slashIndex)
  let apiSlug: string
  try {
    apiSlug = decodeURIComponent(rawSlug)
  } catch {
    apiSlug = rawSlug
  }
  const remainder = slashIndex === -1 ? '/' : rest.slice(slashIndex) || '/'
  const baseMeta = {
    runtime: 'local' as const,
    apiSlug,
    method: String(prepared.method),
    path: remainder,
    sandbox: true as const
  }

  const apis = await options.adapter.listApis()
  const api = apis.find((item) => item.slug === apiSlug)
  if (!api) {
    return localErrorExecution({
      prepared,
      status: 404,
      code: 'api_not_found',
      message: `No existe una API local con slug «${apiSlug}».`,
      meta: baseMeta,
      durationMs: Math.max(0, Math.round(now() - started))
    })
  }

  const endpoints = await options.adapter.listEndpoints(api.id)
  const match = matchEndpointRoute(endpoints, prepared.method, remainder)
  if (!match) {
    const method = String(prepared.method).toUpperCase()
    const pathMatches = endpoints.filter((endpoint) => matchPath(endpoint.path, remainder) !== null)
    if (pathMatches.length > 0) {
      const allowed = [...new Set(pathMatches.map((endpoint) => endpoint.method))].join(', ')
      return localErrorExecution({
        prepared,
        status: 405,
        code: 'method_not_allowed',
        message: `El método ${method} no está definido para ${remainder}. Disponibles: ${allowed}.`,
        meta: { ...baseMeta, apiName: api.name },
        durationMs: Math.max(0, Math.round(now() - started))
      })
    }
    return localErrorExecution({
      prepared,
      status: 404,
      code: 'endpoint_not_found',
      message: `No existe un endpoint para ${method} ${remainder} en la API «${api.name}».`,
      meta: { ...baseMeta, apiName: api.name },
      durationMs: Math.max(0, Math.round(now() - started))
    })
  }

  const { endpoint, params } = match
  const query: Record<string, string> = {}
  url.searchParams.forEach((value, key) => {
    query[key] = value
  })

  const parsedBody = parsePreparedBody(prepared)
  if (!parsedBody.ok) {
    return localErrorExecution({
      prepared,
      status: 400,
      code: 'invalid_input',
      message: parsedBody.message,
      meta: {
        ...baseMeta,
        apiName: api.name,
        endpointId: endpoint.id,
        endpointName: endpoint.name,
        path: remainder
      },
      durationMs: Math.max(0, Math.round(now() - started))
    })
  }

  const requestData: EndpointRequestData = {
    params,
    query,
    headers: { ...prepared.headers },
    body: parsedBody.value
  }

  const run = await runEndpointRequestLocal(endpoint, requestData, { adapter: options.adapter })
  const durationMs = Math.max(0, Math.round(now() - started))
  const bodyText = serializeRunBody(run.body, run.format)
  const headers: Record<string, string> = {}
  for (const [key, value] of Object.entries(run.headers)) headers[key.toLowerCase()] = value
  const defaultContentType = CONTENT_TYPES[run.format] ?? CONTENT_TYPES.json
  if (!hasHeader(headers, 'content-type')) {
    headers['content-type'] = defaultContentType as string
  }
  const contentType = headers['content-type'] ?? defaultContentType

  return {
    status: run.status,
    statusText: STATUS_TEXT[run.status] ?? '',
    responseOk: run.status >= 200 && run.status < 300,
    headers: Object.entries(headers).map(([key, value]) => ({ key, value })),
    headersRecord: headers,
    bodyText,
    bodyBytes: utf8Size(bodyText),
    truncated: bodyText.length > MAX_RESPONSE_BODY_CHARS,
    contentType,
    durationMs,
    url: prepared.url,
    method: prepared.method,
    local: {
      runtime: 'local',
      apiId: api.id,
      apiName: api.name,
      apiSlug: api.slug,
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      method: endpoint.method,
      path: endpoint.path,
      concretePath: remainder,
      trace: run.trace as TraceEntry[],
      logs: run.logs,
      sandbox: true
    }
  }
}
