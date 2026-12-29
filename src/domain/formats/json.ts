import { validateTree } from '@/domain/node/tree-ops'
import {
  FORMAT_ERROR_CODES,
  formatError,
  type FormatCodec,
  type ParseResult,
  type SerializeResult
} from './types'

export const jsonCodec: FormatCodec = {
  id: 'json',
  label: 'JSON',
  extension: 'json',
  mediaType: 'application/json',

  serialize(data): SerializeResult {
    const validated = validateTree(data)
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.invalidTree,
          validated.error.message,
          validated.error.path
        )
      }
    }
    return { ok: true, text: JSON.stringify(validated.value, null, 2), warnings: [] }
  },

  parse(text): ParseResult {
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'JSON no válido'
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.jsonInvalid, `No se pudo leer el JSON: ${detail}`)
      }
    }

    const validated = validateTree(raw)
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.jsonInvalid,
          validated.error.message,
          validated.error.path
        )
      }
    }
    return { ok: true, data: validated.value, warnings: [] }
  }
}
