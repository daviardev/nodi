import type { DataValue, FormatId } from '@/domain/node/types'
import { csvCodec } from './csv'
import { jsonCodec } from './json'
import { tomlCodec } from './toml'
import { tsCodec } from './ts'
import type {
  FormatCodec,
  ParseOptions,
  ParseResult,
  SerializeOptions,
  SerializeResult
} from './types'
import { xmlCodec } from './xml'

export * from './types'
export { jsonCodec } from './json'
export { tomlCodec } from './toml'
export { xmlCodec, sanitizeXmlName } from './xml'
export { csvCodec, inferCsvValue } from './csv'
export { tsCodec } from './ts'

export const FORMAT_CODECS: Record<FormatId, FormatCodec> = {
  json: jsonCodec,
  toml: tomlCodec,
  xml: xmlCodec,
  csv: csvCodec,
  ts: tsCodec
}

export function getCodec(format: FormatId): FormatCodec {
  return FORMAT_CODECS[format]
}

/** Serializa `data` en el formato indicado sin mutar la entrada. */
export function serializeFormat(
  format: FormatId,
  data: DataValue,
  opts?: SerializeOptions
): SerializeResult {
  return FORMAT_CODECS[format].serialize(data, opts)
}

/** Parsea texto en el formato indicado a un árbol canónico. */
export function parseFormat(format: FormatId, text: string, opts?: ParseOptions): ParseResult {
  return FORMAT_CODECS[format].parse(text, opts)
}

/** Detecta el formato por extensión del archivo; `null` si no está soportada. */
export function detectFormatFromFilename(filename: string): FormatId | null {
  const dot = filename.lastIndexOf('.')
  if (dot === -1 || dot === filename.length - 1) return null
  const extension = filename.slice(dot + 1).toLowerCase()
  for (const codec of Object.values(FORMAT_CODECS)) {
    if (codec.extension === extension) return codec.id
  }
  return null
}

export function extensionForFormat(format: FormatId): string {
  return FORMAT_CODECS[format].extension
}

export const SERIALIZE_CODECS_ORDER: FormatId[] = ['json', 'toml', 'xml', 'csv', 'ts']
