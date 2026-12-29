import {
  detectFormatFromFilename,
  extensionForFormat,
  getCodec,
  parseFormat,
  serializeFormat
} from '@/domain/formats'
import type { FormatError, FormatWarning } from '@/domain/formats'
import type { DataValue, FormatId } from '@/domain/node/types'

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024
export const MAX_EXPORT_BASENAME_LENGTH = 80
export const MAX_IMPORT_NAME_LENGTH = 120
const DEFAULT_EXPORT_NAME = 'nodo'
const DEFAULT_IMPORT_NAME = 'nodo_importado'

export type IoResult<T> = { ok: true; value: T } | { ok: false; error: FormatError }

export interface ExportableNode {
  name: string
  format: FormatId
  data: DataValue
}

export interface ExportFile {
  filename: string
  text: string
  mediaType: string
  warnings: FormatWarning[]
}

export interface ImportedNodeDraft {
  name: string
  format: FormatId
  data: DataValue
  warnings: FormatWarning[]
}

const EXTENSIONS = 'Usa .json, .toml, .xml, .csv o .ts.'

/** Sanea el nombre del nodo para usarlo como nombre de archivo. */
export function sanitizeFilename(name: string, fallback = DEFAULT_EXPORT_NAME): string {
  const withoutControl = Array.from(name.trim())
    .map((char) => {
      const code = char.codePointAt(0) ?? 0
      return code < 32 || code === 127 ? '_' : char
    })
    .join('')
  const cleaned = withoutControl
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^\.+/, '')
    .replace(/[. ]+$/g, '')
    .slice(0, MAX_EXPORT_BASENAME_LENGTH)
    .trim()
  return cleaned.length > 0 ? cleaned : fallback
}

/** Nombre sugerido a partir del archivo: sin ruta ni extensión, máx. 120. */
export function suggestNodeNameFromFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? filename
  const dot = base.lastIndexOf('.')
  const withoutExtension = dot > 0 ? base.slice(0, dot) : base
  const name = withoutExtension.trim().slice(0, MAX_IMPORT_NAME_LENGTH).trim()
  return name.length > 0 ? name : DEFAULT_IMPORT_NAME
}

/** Genera el archivo de exportación en el formato activo del nodo. */
export function buildExportFile(node: ExportableNode): IoResult<ExportFile> {
  const result = serializeFormat(node.format, node.data, { nodeName: node.name })
  if (!result.ok) return { ok: false, error: result.error }
  const codec = getCodec(node.format)
  return {
    ok: true,
    value: {
      filename: `${sanitizeFilename(node.name)}.${extensionForFormat(node.format)}`,
      text: result.text,
      mediaType: codec.mediaType,
      warnings: result.warnings
    }
  }
}

/**
 * Interpreta un archivo importado: detecta formato por extensión, parsea con
 * el codec y propone nombre. No crea el nodo (eso lo hace el store/UI).
 */
export function parseImportedFile(
  filename: string,
  text: string,
  options: { maxBytes?: number } = {}
): IoResult<ImportedNodeDraft> {
  const format = detectFormatFromFilename(filename)
  if (!format) {
    return {
      ok: false,
      error: {
        code: 'formato_no_soportado',
        message: `Extensión no soportada para «${filename}». ${EXTENSIONS}`
      }
    }
  }

  const maxBytes = options.maxBytes ?? MAX_IMPORT_FILE_BYTES
  const bytes = new TextEncoder().encode(text).length
  if (bytes > maxBytes) {
    return {
      ok: false,
      error: {
        code: 'archivo_demasiado_grande',
        message: 'El archivo supera el tamaño máximo permitido (5 MB).'
      }
    }
  }

  if (text.trim().length === 0) {
    return {
      ok: false,
      error: {
        code: 'archivo_vacio',
        message: 'El archivo está vacío.'
      }
    }
  }

  const parsed = parseFormat(format, text)
  if (!parsed.ok) return { ok: false, error: parsed.error }

  return {
    ok: true,
    value: {
      name: suggestNodeNameFromFilename(filename),
      format,
      data: parsed.data,
      warnings: parsed.warnings
    }
  }
}
