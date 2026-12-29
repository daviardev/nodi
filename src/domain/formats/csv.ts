import Papa from 'papaparse'
import type { DataObject, DataValue } from '@/domain/node/types'
import { isPlainObject } from '@/domain/node/value'
import { validateTree } from '@/domain/node/tree-ops'
import {
  FORMAT_ERROR_CODES,
  WARNING_CODES,
  formatError,
  warning,
  type FormatCodec,
  type FormatWarning,
  type ParseOptions,
  type ParseResult,
  type SerializeResult
} from './types'

const NUMBER_PATTERN = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

/** Convierte el texto de una celda al tipo inferido (o lo deja string). */
export function inferCsvValue(raw: string, inferTypes: boolean): DataValue {
  if (!inferTypes) return raw
  const value = raw.trim()
  if (value === '' || value.toLowerCase() === 'null') return null
  if (value === 'true') return true
  if (value === 'false') return false
  if (NUMBER_PATTERN.test(value)) {
    const number = Number(value)
    if (Number.isFinite(number)) return number
  }
  return raw
}

function serializeCell(
  value: DataValue | undefined,
  path: [number, string],
  warnings: FormatWarning[]
): string {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  warnings.push(warning(WARNING_CODES.csvJsonCell, path))
  return JSON.stringify(value)
}

export const csvCodec: FormatCodec = {
  id: 'csv',
  label: 'CSV',
  extension: 'csv',
  mediaType: 'text/csv',

  serialize(data): SerializeResult {
    if (!Array.isArray(data)) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.notRepresentable,
          'CSV necesita una lista de objetos en la raíz para exportarse.'
        )
      }
    }
    if (data.some((item) => !isPlainObject(item))) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.notRepresentable,
          'CSV necesita una lista de objetos en la raíz para exportarse.'
        )
      }
    }

    const records = data as DataObject[]
    const columns: string[] = []
    const seen = new Set<string>()
    for (const record of records) {
      for (const key of Object.keys(record)) {
        if (!seen.has(key)) {
          seen.add(key)
          columns.push(key)
        }
      }
    }

    if (columns.length === 0) {
      return { ok: true, text: '', warnings: [] }
    }

    const warnings: FormatWarning[] = []
    const rows = records.map((record, rowIndex) =>
      columns.map((column) => serializeCell(record[column], [rowIndex, column], warnings))
    )

    const text = Papa.unparse({ fields: columns, data: rows }, { newline: '\n' })
    return { ok: true, text, warnings }
  },

  parse(text, opts?: ParseOptions): ParseResult {
    if (text.trim().length === 0) {
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.csvInvalid, 'El CSV está vacío.')
      }
    }

    const parsed = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: 'greedy'
    })

    const fatal = parsed.errors.find((error) => error.code !== 'TooFewFields')
    if (fatal) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.csvInvalid,
          `No se pudo leer el CSV: ${fatal.message}`
        )
      }
    }

    const rows = parsed.data.filter((row) => Array.isArray(row))
    if (rows.length === 0) {
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.csvInvalid, 'El CSV no tiene cabecera.')
      }
    }

    const headers = (rows[0] as string[]).map((header) => header.trim())
    if (headers.length === 0 || headers.some((header) => header.length === 0)) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.csvInvalid,
          'La cabecera del CSV tiene columnas vacías.'
        )
      }
    }

    const warnings: FormatWarning[] = []
    const seen = new Set<string>()
    for (const header of headers) {
      if (seen.has(header)) warnings.push(warning(WARNING_CODES.csvDuplicateHeader, [header]))
      seen.add(header)
    }

    const inferTypes = opts?.inferTypes ?? true
    const records: DataObject[] = []
    for (const row of rows.slice(1)) {
      const record: DataObject = {}
      headers.forEach((header, index) => {
        record[header] = inferCsvValue(row[index] ?? '', inferTypes)
      })
      records.push(record)
    }

    const validated = validateTree(records)
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.csvInvalid,
          validated.error.message,
          validated.error.path
        )
      }
    }
    return { ok: true, data: validated.value, warnings }
  }
}
