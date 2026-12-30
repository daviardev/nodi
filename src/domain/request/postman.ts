import type {
  AuthConfig,
  EnvironmentVariable,
  KeyValueEntry,
  NewSavedRequestInput,
  RequestBody,
  RequestMethod
} from './types'
import { HTTP_METHODS } from './types'

export interface ParsedCollection {
  name: string
  requests: NewSavedRequestInput[]
}

export type PostmanParseResult =
  { ok: true; value: ParsedCollection } | { ok: false; error: string }

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function isMethod(value: string): value is RequestMethod {
  return (HTTP_METHODS as readonly string[]).includes(value.toUpperCase())
}

function parseHeaders(raw: unknown): KeyValueEntry[] {
  if (!Array.isArray(raw)) return []
  const entries: KeyValueEntry[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    if (item.disabled === true) continue
    const key = readString(item.key).trim()
    if (key.length === 0) continue
    entries.push({ key, value: readString(item.value), enabled: true })
  }
  return entries
}

function parseBody(raw: unknown): RequestBody {
  if (!isRecord(raw)) return { type: 'none', content: '' }
  const mode = readString(raw.mode)
  if (mode === 'raw') {
    const content = readString(raw.raw)
    const options = isRecord(raw.options) ? raw.options : null
    const language =
      options && isRecord(options.raw) ? readString(options.raw.language).toLowerCase() : ''
    const trimmed = content.trim()
    const looksJson = trimmed.startsWith('{') || trimmed.startsWith('[') || language === 'json'
    if (looksJson && trimmed.length > 0) {
      try {
        return { type: 'json', content: JSON.stringify(JSON.parse(trimmed), null, 2) }
      } catch {
        return { type: 'text', content }
      }
    }
    return { type: 'text', content }
  }
  if (mode === 'urlencoded' || mode === 'formdata') {
    const list = mode === 'urlencoded' ? raw.urlencoded : raw.formdata
    if (Array.isArray(list)) {
      const pairs: string[] = []
      for (const item of list) {
        if (!isRecord(item) || item.disabled === true) continue
        const key = readString(item.key)
        if (key.length === 0) continue
        const value = item.type === 'file' ? '' : readString(item.value)
        pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      }
      return { type: 'form', content: pairs.join('&') }
    }
  }
  if (mode === 'graphql' && isRecord(raw.graphql)) {
    return { type: 'json', content: readString(raw.graphql.query) }
  }
  return { type: 'none', content: '' }
}

function parseQueryString(query: string): KeyValueEntry[] {
  const params: KeyValueEntry[] = []
  if (query.length === 0) return params
  for (const part of query.split('&')) {
    if (part.length === 0) continue
    const [key, ...rest] = part.split('=')
    if (!key) continue
    try {
      params.push({
        key: decodeURIComponent(key),
        value: decodeURIComponent(rest.join('=')),
        enabled: true
      })
    } catch {
      params.push({ key, value: rest.join('='), enabled: true })
    }
  }
  return params
}

function parseUrl(raw: unknown): { url: string; params: KeyValueEntry[] } {
  if (typeof raw === 'string') {
    const [base, query = ''] = raw.split('?')
    return { url: (base ?? '').trim(), params: parseQueryString(query) }
  }
  if (!isRecord(raw)) return { url: '', params: [] }
  const rawText = readString(raw.raw)
  if (rawText.length > 0) {
    const [base, query = ''] = rawText.split('?')
    const structured = parseQueryEntries(raw.query)
    const params = structured.length > 0 ? structured : parseQueryString(query)
    return { url: (base ?? '').trim(), params }
  }
  const protocol = readString(raw.protocol) || 'https'
  const hostRaw = raw.host
  const host = Array.isArray(hostRaw)
    ? hostRaw.map((item) => readString(item)).join('.')
    : readString(hostRaw)
  const pathRaw = raw.path
  const segments = Array.isArray(pathRaw)
    ? pathRaw.map((item) =>
        typeof item === 'string' ? item : readString((item as UnknownRecord)?.value)
      )
    : readString(pathRaw).split('/')
  const path = segments.filter((segment) => segment !== undefined && segment.length > 0).join('/')
  const port = readString(raw.port)
  const base = `${protocol}://${host}${port ? `:${port}` : ''}${path ? `/${path}` : ''}`
  return { url: base, params: parseQueryEntries(raw.query) }
}

function parseQueryEntries(raw: unknown): KeyValueEntry[] {
  if (!Array.isArray(raw)) return []
  const params: KeyValueEntry[] = []
  for (const item of raw) {
    if (!isRecord(item) || item.disabled === true) continue
    const key = readString(item.key)
    if (key.length === 0) continue
    params.push({ key, value: readString(item.value), enabled: true })
  }
  return params
}

function parseAuth(raw: unknown): AuthConfig {
  if (!isRecord(raw)) return { type: 'none' }
  const type = readString(raw.type)
  const findIn = (list: unknown, name: string): string => {
    if (!Array.isArray(list)) return ''
    const entries: unknown[] = list
    const entry = entries.find((item) => isRecord(item) && readString(item.key) === name) as
      UnknownRecord | undefined
    return entry ? readString(entry.value) : ''
  }
  if (type === 'bearer') {
    return { type: 'bearer', token: findIn(raw.bearer, 'token') }
  }
  if (type === 'basic') {
    return {
      type: 'basic',
      username: findIn(raw.basic, 'username'),
      password: findIn(raw.basic, 'password')
    }
  }
  if (type === 'apikey') {
    return {
      type: 'apiKey',
      key: findIn(raw.apikey, 'key'),
      value: findIn(raw.apikey, 'value'),
      in: findIn(raw.apikey, 'in') === 'query' ? 'query' : 'header'
    }
  }
  return { type: 'none' }
}

interface WalkContext {
  folder: string | null
  requests: NewSavedRequestInput[]
  depth: number
}

function walkItems(items: unknown, context: WalkContext): void {
  if (!Array.isArray(items) || context.depth > 12) return
  for (const item of items) {
    if (!isRecord(item)) continue
    const name = readString(item.name).trim()
    if (Array.isArray(item.item)) {
      walkItems(item.item, {
        folder: name.length > 0 ? name : context.folder,
        requests: context.requests,
        depth: context.depth + 1
      })
      continue
    }
    if (!isRecord(item.request)) continue
    const request = item.request
    const rawMethod = readString(request.method).toUpperCase()
    const method: RequestMethod = isMethod(rawMethod) ? (rawMethod as RequestMethod) : 'GET'
    const { url, params } = parseUrl(request.url)
    const headers = parseHeaders(request.header)
    const body = parseBody(request.body)
    const auth = parseAuth(request.auth)
    const requestName = (name || url || 'Petición importada').slice(0, 120)
    context.requests.push({
      name: requestName,
      method,
      url,
      params,
      headers,
      body,
      auth,
      folder: context.folder
    })
  }
}

/** Parsea una colección Postman v2.0/v2.1 exportada como texto JSON. */
export function parsePostmanCollection(text: string): PostmanParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido.' }
  }
  if (!isRecord(parsed)) return { ok: false, error: 'La colección no tiene el formato esperado.' }
  const info = isRecord(parsed.info) ? parsed.info : null
  const schema = info ? readString(info.schema) : ''
  if (schema.length > 0 && !schema.includes('collection')) {
    return { ok: false, error: 'El esquema no corresponde a una colección Postman.' }
  }
  if (!Array.isArray(parsed.item)) {
    return { ok: false, error: 'La colección no contiene elementos (item).' }
  }
  const requests: NewSavedRequestInput[] = []
  walkItems(parsed.item, { folder: null, requests, depth: 0 })
  if (requests.length === 0) {
    return { ok: false, error: 'La colección no contiene peticiones válidas.' }
  }
  return {
    ok: true,
    value: {
      name: info ? readString(info.name) || 'Colección importada' : 'Colección importada',
      requests
    }
  }
}

/** Construye una colección Postman 2.1 agrupada por carpeta a partir de peticiones guardadas. */
export function buildPostmanRequestsCollection(
  requests: ReadonlyArray<{
    name: string
    method: string
    url: string
    params: KeyValueEntry[]
    headers: KeyValueEntry[]
    body: RequestBody
    auth: AuthConfig
    folder?: string | null
  }>,
  collectionName = 'Nodi'
): Record<string, unknown> {
  const groups = new Map<string, unknown[]>()
  for (const request of requests) {
    const header = request.headers
      .filter((entry) => entry.enabled && entry.key.trim().length > 0)
      .map((entry) => ({ key: entry.key, value: entry.value, type: 'text' }))
    const query = request.params
      .filter((entry) => entry.enabled && entry.key.trim().length > 0)
      .map((entry) => ({ key: entry.key, value: entry.value }))
    const item: Record<string, unknown> = {
      name: request.name,
      request: {
        method: request.method,
        header,
        url: {
          raw: request.url,
          ...(query.length > 0 ? { query } : {})
        }
      }
    }
    const requestRecord = item.request as Record<string, unknown>
    if (request.body.type !== 'none' && request.body.content.length > 0) {
      requestRecord.body = {
        mode: 'raw',
        raw: request.body.content,
        options: {
          raw: { language: request.body.type === 'json' ? 'json' : 'text' }
        }
      }
      if (!header.some((entry) => entry.key.toLowerCase() === 'content-type')) {
        header.push({
          key: 'Content-Type',
          value:
            request.body.type === 'json'
              ? 'application/json'
              : request.body.type === 'form'
                ? 'application/x-www-form-urlencoded'
                : 'text/plain',
          type: 'text'
        })
      }
    }
    if (request.auth.type !== 'none') {
      const auth = request.auth
      requestRecord.auth =
        auth.type === 'bearer'
          ? { type: 'bearer', bearer: [{ key: 'token', value: auth.token, type: 'string' }] }
          : auth.type === 'basic'
            ? {
                type: 'basic',
                basic: [
                  { key: 'username', value: auth.username, type: 'string' },
                  { key: 'password', value: auth.password, type: 'string' }
                ]
              }
            : {
                type: 'apikey',
                apikey: [
                  { key: 'key', value: auth.key, type: 'string' },
                  { key: 'value', value: auth.value, type: 'string' },
                  { key: 'in', value: auth.in, type: 'string' }
                ]
              }
    }
    const folder = request.folder?.trim() || 'Sin carpeta'
    const list = groups.get(folder) ?? []
    list.push(item)
    groups.set(folder, list)
  }
  return {
    info: {
      name: collectionName,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    item: Array.from(groups.entries()).map(([folder, list]) => ({
      name: folder,
      item: list
    }))
  }
}

export interface ParsedPostmanEnvironment {
  name: string
  variables: EnvironmentVariable[]
}

export type PostmanEnvironmentResult =
  { ok: true; value: ParsedPostmanEnvironment } | { ok: false; error: string }

/** Parsea un entorno exportado de Postman (JSON con `values`). */
export function parsePostmanEnvironment(text: string): PostmanEnvironmentResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  if (!isRecord(raw) || !Array.isArray(raw.values)) {
    return { ok: false, error: 'El archivo no es un entorno de Postman válido.' }
  }
  const variables: EnvironmentVariable[] = []
  for (const item of raw.values) {
    if (!isRecord(item) || item.enabled === false) continue
    const key = readString(item.key).trim()
    if (key.length === 0) continue
    variables.push({
      key,
      value: readString(item.value),
      enabled: true,
      ...(item.type === 'secret' ? { secret: true } : {})
    })
  }
  if (variables.length === 0) {
    return { ok: false, error: 'El entorno no contiene variables activas.' }
  }
  const name = (readString(raw.name).trim() || 'Entorno importado').slice(0, 120)
  return { ok: true, value: { name, variables } }
}
