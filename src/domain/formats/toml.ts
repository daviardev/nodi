import { parse as parseToml, stringify as stringifyToml } from 'smol-toml'
import { validateTree } from '@/domain/node/tree-ops'
import type { DataObject, DataValue } from '@/domain/node/types'
import { isPlainObject } from '@/domain/node/value'
import {
  FORMAT_ERROR_CODES,
  WARNING_CODES,
  formatError,
  warning,
  type FormatCodec,
  type FormatWarning,
  type ParseResult,
  type SerializeResult
} from './types'

/** Quita `null` (TOML no los admite) y anota un aviso por cada omisión. */
function omitNulls(
  value: DataValue,
  path: (string | number)[],
  warnings: FormatWarning[]
): DataValue {
  if (value === null) return null
  if (Array.isArray(value)) {
    const result: DataValue[] = []
    value.forEach((item, index) => {
      if (item === null) {
        warnings.push(warning(WARNING_CODES.tomlNullOmitted, [...path, index]))
      } else {
        result.push(omitNulls(item, [...path, index], warnings))
      }
    })
    return result
  }
  if (isPlainObject(value)) {
    const result: DataObject = {}
    for (const key of Object.keys(value)) {
      const child = value[key] as DataValue
      if (child === null) {
        warnings.push(warning(WARNING_CODES.tomlNullOmitted, [...path, key]))
      } else {
        result[key] = omitNulls(child, [...path, key], warnings)
      }
    }
    return result
  }
  return value
}

/** Convierte fechas de TOML (TomlDate) y objetos raros a estructuras JSON-safe. */
function normalizeParsed(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map((item) => normalizeParsed(item))
  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      result[key] = normalizeParsed((value as Record<string, unknown>)[key])
    }
    return result
  }
  return value
}

export const tomlCodec: FormatCodec = {
  id: 'toml',
  label: 'TOML',
  extension: 'toml',
  mediaType: 'application/toml',

  serialize(data): SerializeResult {
    if (!isPlainObject(data)) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.notRepresentable,
          'TOML necesita un objeto en la raíz para exportarse.'
        )
      }
    }

    const warnings: FormatWarning[] = []
    const prepared = omitNulls(data, [], warnings)

    try {
      const text = stringifyToml(prepared as DataObject)
      return { ok: true, text, warnings }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'valor no representable'
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.notRepresentable,
          `TOML no puede representar esta estructura: ${detail}`
        )
      }
    }
  },

  parse(text): ParseResult {
    let raw: unknown
    try {
      raw = parseToml(text)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'TOML no válido'
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.tomlInvalid, `No se pudo leer el TOML: ${detail}`)
      }
    }

    const validated = validateTree(normalizeParsed(raw))
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.tomlInvalid,
          validated.error.message,
          validated.error.path
        )
      }
    }
    return { ok: true, data: validated.value, warnings: [] }
  }
}
