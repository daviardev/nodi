import { interpolateRequest } from '@/domain/request/interpolate'
import type { RequestMethod, SavedRequest } from '@/domain/request/types'
import type { TraceEntry } from '@/domain/flows/types'

export const MAX_RESPONSE_BODY_CHARS = 200_000

export interface PreparedRequest {
  url: string
  method: RequestMethod
  headers: Record<string, string>
  body: string | undefined
  missing: string[]
}

export interface RequestPreparationError {
  code: 'empty_url' | 'invalid_url'
  message: string
}

export type PrepareOutcome =
  { ok: true; value: PreparedRequest } | { ok: false; error: RequestPreparationError }

export interface ResponseHeader {
  key: string
  value: string
}

export interface LocalExecutionMeta {
  runtime: 'local'
  apiId?: string
  apiName?: string
  apiSlug: string
  endpointId?: string
  endpointName?: string
  method: string
  path: string
  concretePath?: string
  trace: TraceEntry[]
  logs: string[]
  sandbox: true
}

export interface ExecutionResult {
  status: number
  statusText: string
  responseOk: boolean
  headers: ResponseHeader[]
  headersRecord: Record<string, string>
  bodyText: string
  bodyBytes: number
  truncated: boolean
  contentType: string | null
  durationMs: number
  url: string
  method: RequestMethod
  /** Presente cuando la petición se ejecutó contra una API local (sandbox). */
  local?: LocalExecutionMeta
  /** Presente cuando la respuesta proviene de un mock guardado. */
  mock?: boolean
}

export type ExecutionErrorKind = 'aborted' | 'network'

export type ExecutionOutcome =
  | { ok: true; value: ExecutionResult }
  | { ok: false; error: { kind: ExecutionErrorKind; message: string } }

export interface ExecuteRequestOptions {
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  now?: () => number
  maxDisplayChars?: number
}

function utf8Size(text: string): number {
  return new TextEncoder().encode(text).length
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

/** Base64 de un texto UTF-8 (para `Authorization: Basic`). */
export function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  if (typeof btoa === 'function') return btoa(binary)
  // Entornos sin btoa (tests en Node antiguo): Buffer si existe.
  const buffer = (
    globalThis as {
      Buffer?: { from(input: string, enc: string): { toString(enc: string): string } }
    }
  ).Buffer
  if (buffer) return buffer.from(binary, 'binary').toString('base64')
  throw new Error('No se pudo codificar la autenticación Basic.')
}

function setHeaderCaseInsensitive(
  headers: Record<string, string>,
  key: string,
  value: string
): void {
  for (const existing of Object.keys(headers)) {
    if (existing.toLowerCase() === key.toLowerCase()) delete headers[existing]
  }
  headers[key] = value
}

function hasHeaderCaseInsensitive(headers: Record<string, string>, key: string): boolean {
  return Object.keys(headers).some((existing) => existing.toLowerCase() === key.toLowerCase())
}

/**
 * Interpola y prepara una petición para `fetch`: URL absoluta/relativa válida,
 * query params, headers, auth y body con Content-Type por defecto.
 */
export function prepareRequest(
  request: SavedRequest,
  variables: Record<string, string>,
  options: { baseUrl?: string } = {}
): PrepareOutcome {
  const { request: resolved, missing } = interpolateRequest(request, variables)
  const rawUrl = resolved.url.trim()
  if (rawUrl.length === 0) {
    return { ok: false, error: { code: 'empty_url', message: 'Escribe una URL para enviar.' } }
  }

  const isRelative = rawUrl.startsWith('/')
  const base =
    options.baseUrl ??
    (typeof globalThis.location !== 'undefined' ? globalThis.location.origin : undefined)
  if (!isRelative && !/^https?:\/\//i.test(rawUrl)) {
    return {
      ok: false,
      error: {
        code: 'invalid_url',
        message: 'La URL debe empezar por http://, https:// o /.'
      }
    }
  }
  if (isRelative && !base) {
    return {
      ok: false,
      error: { code: 'invalid_url', message: 'La URL relativa necesita una URL base.' }
    }
  }

  let url: URL
  try {
    url = new URL(rawUrl, isRelative ? base : undefined)
  } catch {
    return { ok: false, error: { code: 'invalid_url', message: 'La URL no es válida.' } }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return {
      ok: false,
      error: { code: 'invalid_url', message: 'Solo se admiten URLs http:// o https://.' }
    }
  }

  for (const param of resolved.params) {
    if (!param.enabled) continue
    const key = param.key.trim()
    if (key.length === 0) continue
    url.searchParams.append(key, param.value)
  }

  const headers: Record<string, string> = {}
  for (const header of resolved.headers) {
    if (!header.enabled) continue
    const key = header.key.trim()
    if (key.length === 0) continue
    setHeaderCaseInsensitive(headers, key, header.value)
  }

  const auth = resolved.auth
  if (auth.type === 'bearer') {
    setHeaderCaseInsensitive(headers, 'Authorization', `Bearer ${auth.token}`)
  } else if (auth.type === 'basic') {
    const encoded = encodeBase64Utf8(`${auth.username}:${auth.password}`)
    setHeaderCaseInsensitive(headers, 'Authorization', `Basic ${encoded}`)
  } else if (auth.type === 'apiKey' && auth.key.trim().length > 0) {
    if (auth.in === 'header') {
      setHeaderCaseInsensitive(headers, auth.key.trim(), auth.value)
    } else {
      url.searchParams.append(auth.key.trim(), auth.value)
    }
  }

  const method = resolved.method
  const allowsBody = method !== 'GET' && method !== 'HEAD'
  let body: string | undefined
  if (allowsBody && resolved.body.type !== 'none') {
    body = resolved.body.content
    if (!hasHeaderCaseInsensitive(headers, 'Content-Type')) {
      if (resolved.body.type === 'json') headers['Content-Type'] = 'application/json'
      else if (resolved.body.type === 'text') headers['Content-Type'] = 'text/plain'
      else if (resolved.body.type === 'form') {
        headers['Content-Type'] = 'application/x-www-form-urlencoded'
      }
    }
  }

  return {
    ok: true,
    value: { url: url.toString(), method, headers, body, missing }
  }
}

function defaultNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

/** Ejecuta una petición preparada con `fetch` directo, midiendo tiempo y tamaño. */
export async function executeRequest(
  prepared: PreparedRequest,
  options: ExecuteRequestOptions = {}
): Promise<ExecutionOutcome> {
  const fetchImpl =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : undefined)
  if (!fetchImpl) {
    return { ok: false, error: { kind: 'network', message: 'fetch no está disponible.' } }
  }
  const now = options.now ?? defaultNow
  const started = now()

  try {
    const response = await fetchImpl(prepared.url, {
      method: prepared.method,
      headers: prepared.headers,
      body: prepared.body,
      signal: options.signal
    })
    const fullText = await response.text()
    const durationMs = Math.max(0, Math.round(now() - started))
    const bodyBytes = utf8Size(fullText)
    const limit = options.maxDisplayChars ?? MAX_RESPONSE_BODY_CHARS
    const truncated = fullText.length > limit
    const bodyText = truncated ? fullText.slice(0, limit) : fullText

    const headers: ResponseHeader[] = []
    const headersRecord: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      headers.push({ key, value })
      headersRecord[key] = value
    })

    return {
      ok: true,
      value: {
        status: response.status,
        statusText: response.statusText,
        responseOk: response.ok,
        headers,
        headersRecord,
        bodyText,
        bodyBytes,
        truncated,
        contentType: response.headers.get('content-type'),
        durationMs,
        url: prepared.url,
        method: prepared.method
      }
    }
  } catch (error) {
    if (isAbortError(error) || options.signal?.aborted) {
      return { ok: false, error: { kind: 'aborted', message: 'Petición cancelada.' } }
    }
    return {
      ok: false,
      error: {
        kind: 'network',
        message:
          error instanceof Error && error.message.length > 0
            ? error.message
            : 'No se pudo completar la petición.'
      }
    }
  }
}
