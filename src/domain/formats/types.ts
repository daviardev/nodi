import type { DataValue, FormatId, Path } from '@/domain/node/types'

/** Aviso no fatal durante serialización/parseo (p. ej. pérdida de tipos). */
export interface FormatWarning {
  code: string
  message: string
  path?: Path
}

export interface FormatError {
  code: string
  message: string
  path?: Path
}

export type SerializeResult =
  { ok: true; text: string; warnings: FormatWarning[] } | { ok: false; error: FormatError }

export type ParseResult =
  { ok: true; data: DataValue; warnings: FormatWarning[] } | { ok: false; error: FormatError }

export interface SerializeOptions {
  /** Nombre del nodo; algunos formatos (XML) lo usan como elemento raíz. */
  nodeName?: string
}

export interface ParseOptions {
  /**
   * Inferir números, booleanos y null en CSV (por defecto `true`).
   * El resto de formatos lo ignora.
   */
  inferTypes?: boolean
}

export interface FormatCodec {
  id: FormatId
  label: string
  extension: string
  mediaType: string
  serialize(data: DataValue, opts?: SerializeOptions): SerializeResult
  parse(text: string, opts?: ParseOptions): ParseResult
}

/** Códigos de aviso estables (ver AGENTS.md §8.2). */
export const WARNING_CODES = {
  tomlNullOmitted: 'null_omitido',
  xmlTypesAsText: 'xml_tipos_como_texto',
  xmlSanitizedNames: 'xml_nombres_saneados',
  csvJsonCell: 'celda_json',
  csvDuplicateHeader: 'csv_cabecera_duplicada'
} as const

export const WARNING_MESSAGES: Record<string, string> = {
  [WARNING_CODES.tomlNullOmitted]: 'Las claves con valor null se omiten en TOML.',
  [WARNING_CODES.xmlTypesAsText]:
    'XML guarda los valores como texto: al reimportar pueden cambiar de tipo.',
  [WARNING_CODES.xmlSanitizedNames]:
    'Algunos nombres de etiqueta no son válidos en XML y se han saneado.',
  [WARNING_CODES.csvJsonCell]: 'Las celdas con objetos o listas se guardan como JSON.',
  [WARNING_CODES.csvDuplicateHeader]:
    'Hay cabeceras repetidas en el CSV: se conserva la última columna con ese nombre.'
}

export function warning(code: string, path?: Path, message?: string): FormatWarning {
  const result: FormatWarning = {
    code,
    message: message ?? WARNING_MESSAGES[code] ?? code
  }
  if (path && path.length > 0) result.path = [...path]
  return result
}

export function formatError(code: string, message: string, path?: Path): FormatError {
  const error: FormatError = { code, message }
  if (path && path.length > 0) error.path = [...path]
  return error
}

/** Códigos de error de formato. */
export const FORMAT_ERROR_CODES = {
  notRepresentable: 'formato_no_representable',
  invalidTree: 'arbol_invalido',
  serializationFailed: 'serializacion_fallida',
  jsonInvalid: 'json_invalido',
  tomlInvalid: 'toml_invalido',
  xmlInvalid: 'xml_invalido',
  csvInvalid: 'csv_invalido',
  tsInvalid: 'ts_invalido'
} as const
