import { parseOpenApiDocument } from '@/domain/api/export'
import { buildSampleRequest } from '@/domain/api/input'
import type { NewSavedRequestInput } from './types'

export interface ImportedOpenApiRequests {
  ok: true
  value: { name: string; requests: NewSavedRequestInput[] }
}

export type ImportedOpenApiResult = ImportedOpenApiRequests | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Convierte un OpenAPI 3.x en peticiones guardables del Playground. */
export function parseOpenApiRequests(text: string): ImportedOpenApiResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  const parsed = parseOpenApiDocument(text)
  if (!parsed.ok) return { ok: false, error: parsed.error }
  let baseUrl = 'https://api.ejemplo.dev'
  if (isRecord(raw) && Array.isArray(raw.servers) && isRecord(raw.servers[0])) {
    const url = raw.servers[0].url
    if (typeof url === 'string' && url.trim().length > 0) {
      baseUrl = url.trim().startsWith('/') ? `{{baseUrl}}${url.trim()}` : url.trim()
    }
  }
  const folder = `OpenAPI · ${parsed.value.api.name}`.slice(0, 80)
  const requests: NewSavedRequestInput[] = parsed.value.endpoints.map((endpoint) => {
    const sample = buildSampleRequest(endpoint.input)
    const url = `${baseUrl.replace(/\/$/, '')}${endpoint.path.replace(
      /:([A-Za-z_][A-Za-z0-9_]*)/g,
      '{{$1}}'
    )}`
    const params = Object.entries(sample.query).map(([key, value]) => ({
      key,
      value,
      enabled: true
    }))
    const headers = Object.entries(sample.headers).map(([key, value]) => ({
      key,
      value,
      enabled: true
    }))
    const hasBody = sample.body !== undefined && sample.body !== null
    return {
      name: endpoint.name,
      method: endpoint.method,
      url,
      params,
      headers,
      body: hasBody
        ? { type: 'json' as const, content: JSON.stringify(sample.body, null, 2) }
        : { type: 'none' as const, content: '' },
      auth: { type: 'none' as const },
      folder
    }
  })
  return { ok: true, value: { name: parsed.value.api.name, requests } }
}
