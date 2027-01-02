import type { BodyType, KeyValueEntry, NewSavedRequestInput, RequestMethod } from './types'
import { HTTP_METHODS } from './types'

const STATIC_TYPES = new Set([
  'image',
  'stylesheet',
  'font',
  'script',
  'media',
  'websocket',
  'manifest'
])
const STATIC_EXTENSION =
  /\.(?:js|mjs|css|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|map|mp4|webm|mp3|wav)(?:$|\?)/i
const SKIPPED_HEADERS = new Set(['content-length', 'host', 'connection', 'accept-encoding'])

interface HarNameValue {
  name?: unknown
  value?: unknown
}

interface HarEntry {
  _resourceType?: unknown
  request?: {
    method?: unknown
    url?: unknown
    headers?: unknown
    queryString?: unknown
    postData?: { mimeType?: unknown; text?: unknown; params?: unknown }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toEntries(value: unknown): KeyValueEntry[] {
  if (!Array.isArray(value)) return []
  const result: KeyValueEntry[] = []
  for (const item of value) {
    if (!isRecord(item)) continue
    const entry = item as HarNameValue
    if (typeof entry.name !== 'string' || entry.name.length === 0) continue
    result.push({
      key: entry.name,
      value: typeof entry.value === 'string' ? entry.value : String(entry.value ?? ''),
      enabled: true
    })
  }
  return result
}

function decodeDataUrl(text: string): string | null {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(text)
  if (!match) return null
  try {
    return match[2] ? atob(match[3] ?? '') : decodeURIComponent(match[3] ?? '')
  } catch {
    return null
  }
}

/** Convierte un archivo HAR del navegador en peticiones guardadas del Playground. */
export function parseHarRequests(
  text: string
): { ok: true; value: NewSavedRequestInput[] } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text) as unknown
  } catch {
    return { ok: false, error: 'El archivo HAR no es un JSON válido.' }
  }
  if (!isRecord(raw) || !isRecord(raw.log) || !Array.isArray(raw.log.entries)) {
    return { ok: false, error: 'El archivo no tiene la estructura de un HAR (log.entries).' }
  }
  const entries = raw.log.entries as HarEntry[]
  const requests: NewSavedRequestInput[] = []
  const seen = new Set<string>()

  for (const entry of entries) {
    if (requests.length >= 200) break
    if (!entry || typeof entry !== 'object' || !entry.request) continue
    const methodRaw =
      typeof entry.request.method === 'string' ? entry.request.method.toUpperCase() : 'GET'
    if (!(HTTP_METHODS as readonly string[]).includes(methodRaw) || methodRaw === 'OPTIONS')
      continue
    const method = methodRaw as RequestMethod
    const urlRaw = typeof entry.request.url === 'string' ? entry.request.url : ''
    if (!/^https?:\/\//i.test(urlRaw)) continue
    const resourceType = typeof entry._resourceType === 'string' ? entry._resourceType : ''
    if (STATIC_TYPES.has(resourceType)) continue
    if (resourceType && !['xhr', 'fetch'].includes(resourceType)) continue
    if (STATIC_EXTENSION.test(urlRaw)) continue
    const key = `${method} ${urlRaw}`
    if (seen.has(key)) continue
    seen.add(key)

    let url: URL
    try {
      url = new URL(urlRaw)
    } catch {
      continue
    }
    const query = toEntries(entry.request.queryString)
    const headers = toEntries(entry.request.headers).filter(
      (header) => !header.key.startsWith(':') && !SKIPPED_HEADERS.has(header.key.toLowerCase())
    )
    let body = { type: 'none' as BodyType, content: '' }
    const postData = entry.request.postData
    if (postData && typeof postData.text === 'string' && postData.text.length > 0) {
      const mime = typeof postData.mimeType === 'string' ? postData.mimeType.toLowerCase() : ''
      const content = decodeDataUrl(postData.text) ?? postData.text
      body = { type: mime.includes('json') ? 'json' : 'text', content }
    } else if (postData && Array.isArray(postData.params) && postData.params.length > 0) {
      const params = new URLSearchParams()
      for (const item of postData.params) {
        if (!isRecord(item)) continue
        if (typeof item.name === 'string') {
          params.append(
            item.name,
            typeof item.value === 'string' ? item.value : String(item.value ?? '')
          )
        }
      }
      if (params.size > 0) body = { type: 'form', content: params.toString() }
    }

    const path = url.pathname === '/' ? '' : url.pathname
    requests.push({
      name: `${method} ${url.hostname}${path}`.slice(0, 120),
      method,
      url: `${url.origin}${url.pathname}`,
      params: query,
      headers,
      body,
      auth: { type: 'none' },
      folder: url.hostname.slice(0, 80)
    })
  }

  if (requests.length === 0) {
    return { ok: false, error: 'El HAR no contiene peticiones XHR/fetch compatibles.' }
  }
  return { ok: true, value: requests }
}
