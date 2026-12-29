import { XMLParser } from 'fast-xml-parser'
import { validateTree } from '@/domain/node/tree-ops'
import type { DataValue, Path } from '@/domain/node/types'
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

const VALID_XML_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/

/** Sanea un nombre de etiqueta o atributo XML; devuelve si cambió. */
export function sanitizeXmlName(name: string): { name: string; changed: boolean } {
  let clean = name.replace(/[^A-Za-z0-9_.-]/g, '_')
  if (clean.length === 0) clean = 'elemento'
  if (!/^[A-Za-z_]/.test(clean)) clean = `_${clean}`
  if (!VALID_XML_NAME.test(clean)) clean = clean.replace(/[^A-Za-z0-9_.-]/g, '_')
  return { name: clean, changed: clean !== name }
}

function escapeXmlText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeXmlAttribute(text: string): string {
  return escapeXmlText(text).replace(/"/g, '&quot;')
}

function scalarToXmlText(value: DataValue): string {
  if (value === null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function serializeNode(
  tag: string,
  value: DataValue,
  path: Path,
  depth: number,
  warnings: FormatWarning[]
): string {
  const indent = '  '.repeat(depth)

  if (value === null) return `${indent}<${tag}/>`
  if (typeof value !== 'object') {
    const text = escapeXmlText(scalarToXmlText(value))
    return text.length === 0 ? `${indent}<${tag}/>` : `${indent}<${tag}>${text}</${tag}>`
  }

  if (Array.isArray(value)) {
    return value
      .map((item, index) => serializeNode(tag, item, [...path, index], depth, warnings))
      .join('\n')
  }

  const attributes: string[] = []
  const children: string[] = []
  let text = ''
  let hasChildren = false

  for (const key of Object.keys(value)) {
    const child = value[key] as DataValue
    if (key === '#text') {
      text = escapeXmlText(scalarToXmlText(child))
      continue
    }
    if (key.startsWith('@')) {
      const rawName = key.slice(1)
      const sanitized = sanitizeXmlName(rawName)
      if (sanitized.changed) {
        warnings.push(warning(WARNING_CODES.xmlSanitizedNames, [...path, key]))
      }
      attributes.push(`${sanitized.name}="${escapeXmlAttribute(scalarToXmlText(child))}"`)
      continue
    }
    const sanitized = sanitizeXmlName(key)
    if (sanitized.changed) {
      warnings.push(warning(WARNING_CODES.xmlSanitizedNames, [...path, key]))
    }
    children.push(serializeNode(sanitized.name, child, [...path, key], depth + 1, warnings))
    hasChildren = true
  }

  const open = attributes.length > 0 ? `<${tag} ${attributes.join(' ')}>` : `<${tag}>`

  if (!hasChildren) {
    if (text.length === 0) {
      return attributes.length > 0
        ? `${indent}<${tag} ${attributes.join(' ')}/>`
        : `${indent}<${tag}/>`
    }
    return `${indent}${open}${text}</${tag}>`
  }

  const textPrefix = text.length > 0 ? `${indent}  ${text}\n` : ''
  return `${indent}${open}\n${textPrefix}${children.join('\n')}\n${indent}</${tag}>`
}

function createParser(): XMLParser {
  return new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@',
    textNodeName: '#text',
    parseTagValue: false,
    parseAttributeValue: false,
    trimValues: false,
    ignoreDeclaration: true,
    ignorePiTags: true,
    processEntities: true
  })
}

/** Normaliza la salida del parser (todo texto) a un DataValue. */
function normalizeXmlValue(value: unknown): unknown {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (value === null || typeof value === 'undefined') return ''
  if (Array.isArray(value)) return value.map((item) => normalizeXmlValue(item))
  if (typeof value === 'object') {
    const source = value as Record<string, unknown>
    const keys = Object.keys(source)
    const result: Record<string, unknown> = {}
    for (const key of keys) {
      // El sangrado entre etiquetas hijas no es texto real del contenido.
      if (key === '#text' && keys.length > 1) {
        const raw = source[key]
        if (typeof raw === 'string' && raw.trim() === '') continue
      }
      result[key] = normalizeXmlValue(source[key])
    }
    return result
  }
  return String(value)
}

export const xmlCodec: FormatCodec = {
  id: 'xml',
  label: 'XML',
  extension: 'xml',
  mediaType: 'application/xml',

  serialize(data, opts): SerializeResult {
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

    const warnings: FormatWarning[] = []
    const rootSanitized = sanitizeXmlName(opts?.nodeName?.trim() || 'root')
    if (rootSanitized.changed) {
      warnings.push(
        warning(
          WARNING_CODES.xmlSanitizedNames,
          [],
          `La raíz «${opts?.nodeName}» no era un nombre XML válido; se usó «${rootSanitized.name}».`
        )
      )
    }

    const value = validated.value
    try {
      if (Array.isArray(value)) {
        // La raíz es un arreglo: cada elemento se serializa como <item>.
        const children = value
          .map((item, index) => serializeNode('item', item, [index], 1, warnings))
          .join('\n')
        const text = `<${rootSanitized.name}>\n${children}\n</${rootSanitized.name}>`
        return { ok: true, text, warnings }
      }
      if (isPlainObject(value)) {
        const rootChildren = serializeNode(rootSanitized.name, value, [], 0, warnings)
        return { ok: true, text: rootChildren, warnings }
      }
      const text = serializeNode(rootSanitized.name, value, [], 0, warnings)
      return { ok: true, text, warnings }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'valor no representable'
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.notRepresentable,
          `XML no puede representar esta estructura: ${detail}`
        )
      }
    }
  },

  parse(text): ParseResult {
    if (text.trim().length === 0) {
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.xmlInvalid, 'El XML está vacío.')
      }
    }

    let parsed: unknown
    try {
      parsed = createParser().parse(text)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'XML no válido'
      return {
        ok: false,
        error: formatError(FORMAT_ERROR_CODES.xmlInvalid, `No se pudo leer el XML: ${detail}`)
      }
    }

    if (!isPlainObject(parsed)) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.xmlInvalid,
          'No se encontró un elemento raíz en el XML.'
        )
      }
    }
    const roots = Object.keys(parsed)
    if (roots.length !== 1) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.xmlInvalid,
          'El XML debe tener exactamente un elemento raíz.'
        )
      }
    }

    const rootName = roots[0] as string
    const normalized = normalizeXmlValue(parsed[rootName])
    const validated = validateTree(normalized)
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.xmlInvalid,
          validated.error.message,
          validated.error.path
        )
      }
    }

    return {
      ok: true,
      data: validated.value,
      warnings: [warning(WARNING_CODES.xmlTypesAsText)]
    }
  }
}
