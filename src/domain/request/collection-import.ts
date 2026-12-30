import { parseOpenApiRequests } from './openapi-import'
import { parsePostmanCollection } from './postman'
import type { NewSavedRequestInput } from './types'

export interface ImportedRequestsCollection {
  name: string
  requests: NewSavedRequestInput[]
}

export type ImportedRequestsResult =
  { ok: true; value: ImportedRequestsCollection } | { ok: false; error: string }

/** Detecta colecciones Postman y documentos OpenAPI 3.x. */
export function parseRequestsCollection(text: string): ImportedRequestsResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>
    if (typeof record.openapi === 'string') {
      const parsed = parseOpenApiRequests(text)
      if (parsed.ok) return parsed
      return { ok: false, error: parsed.error }
    }
  }
  const postman = parsePostmanCollection(text)
  if (postman.ok) return postman
  return { ok: false, error: postman.error }
}
