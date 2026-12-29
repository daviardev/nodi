import { parseFormat } from '@/domain/formats'
import type { FormatError, FormatWarning } from '@/domain/formats'
import type { DataValue, FormatId } from '@/domain/node/types'

export const RESPONSE_FORMATS = ['json', 'xml', 'csv', 'toml'] as const
export type ResponseFormat = (typeof RESPONSE_FORMATS)[number]

export type ResponseToNodeResult =
  | {
      ok: true
      format: ResponseFormat
      data: DataValue
      warnings: FormatWarning[]
      suggestedName: string
    }
  | { ok: false; error: FormatError }

/** Detecta el formato de respuesta por Content-Type y, si falta, por el cuerpo. */
export function detectResponseFormat(
  contentType: string | null | undefined,
  body: string
): ResponseFormat | null {
  const type = (contentType ?? '').toLowerCase()
  if (type.includes('json') || type.includes('+json')) return 'json'
  if (type.includes('xml')) return 'xml'
  if (type.includes('csv')) return 'csv'
  if (type.includes('toml')) return 'toml'

  const trimmed = body.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json'
  if (trimmed.startsWith('<')) return 'xml'
  return null
}

function hostFromUrl(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.hostname || 'api'
  } catch {
    return 'api'
  }
}

/** Nombre sugerido para el nodo creado: `respuesta_<host>_<n>`. */
export function suggestResponseNodeName(url: string, index: number): string {
  const host = hostFromUrl(url)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  const safeHost = host.length > 0 ? host.slice(0, 40) : 'api'
  const n = Math.max(1, Math.trunc(index))
  return `respuesta_${safeHost}_${n}`.slice(0, 120)
}

export interface ResponseToNodeInput {
  body: string
  contentType?: string | null
  format?: ResponseFormat
  url?: string
  index?: number
}

/**
 * Convierte el cuerpo de una respuesta HTTP en árbol canónico reutilizando los
 * codecs de Nodi. Si el formato no se indica ni se detecta, devuelve error.
 */
export function responseToNode(input: ResponseToNodeInput): ResponseToNodeResult {
  const format = input.format ?? detectResponseFormat(input.contentType, input.body)
  if (!format) {
    return {
      ok: false,
      error: {
        code: 'formato_no_detectado',
        message:
          'No se pudo detectar el formato de la respuesta. Elige JSON, XML, CSV o TOML manualmente.'
      }
    }
  }

  const parsed = parseFormat(format as FormatId, input.body)
  if (!parsed.ok) return { ok: false, error: parsed.error }

  return {
    ok: true,
    format,
    data: parsed.data,
    warnings: parsed.warnings,
    suggestedName: suggestResponseNodeName(input.url ?? '', input.index ?? 1)
  }
}
