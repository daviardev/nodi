import { HERO_DEMO_MESSAGES } from './hero-demo-messages'

/**
 * Demo interactiva del hero: datos de ejemplo y serializadores ligeros
 * para el preludio de formatos y API de la landing. Es lógica pura y sin
 * efectos secundarios; los codecs definitivos viven en `src/domain/formats/` (F1).
 */

export type DemoFormat = 'json' | 'toml' | 'xml' | 'csv' | 'ts'
export type DemoNodeId = 'api-config' | 'endpoints' | 'base-url' | 'timeout' | 'retry'
export type DemoValue =
  null | boolean | number | string | DemoValue[] | { [key: string]: DemoValue }
export type DemoTint = 'brand' | 'orange' | 'green' | 'amber' | 'violet' | 'mint'

export interface DemoNode {
  id: DemoNodeId
  title: string
  fileBase: string
  icon: string
  tint: DemoTint
  endpoint: string
  data: DemoValue
}

export interface DemoFormatIssue {
  code: string
  message: string
}

export type DemoFormatResult =
  | { ok: true; text: string; warnings: DemoFormatIssue[] }
  | { ok: false; error: DemoFormatIssue & { hintNode?: DemoNodeId } }

export const DEMO_FORMAT_ORDER: readonly DemoFormat[] = ['json', 'toml', 'xml', 'csv', 'ts']

export const DEMO_FORMAT_META: Record<DemoFormat, { extension: string; mediaType: string }> = {
  json: { extension: 'json', mediaType: 'application/json' },
  toml: { extension: 'toml', mediaType: 'application/toml' },
  xml: { extension: 'xml', mediaType: 'application/xml' },
  csv: { extension: 'csv', mediaType: 'text/csv' },
  ts: { extension: 'ts', mediaType: 'text/typescript' }
}

export const DEMO_NODES: Record<DemoNodeId, DemoNode> = {
  'api-config': {
    id: 'api-config',
    title: 'api_config',
    fileBase: 'api_config',
    icon: '{ }',
    tint: 'brand',
    endpoint: 'https://api.dev/config',
    data: { host: 'api.dev', port: 8443, ssl: true }
  },
  endpoints: {
    id: 'endpoints',
    title: 'endpoints',
    fileBase: 'endpoints',
    icon: '[ ]',
    tint: 'orange',
    endpoint: 'https://api.dev/endpoints',
    data: [
      { ruta: '/users', metodo: 'GET' },
      { ruta: '/posts', metodo: 'GET' }
    ]
  },
  'base-url': {
    id: 'base-url',
    title: 'base_url',
    fileBase: 'base_url',
    icon: 'Aa',
    tint: 'green',
    endpoint: 'https://api.dev',
    data: { value: 'https://api.dev' }
  },
  timeout: {
    id: 'timeout',
    title: 'timeout',
    fileBase: 'timeout',
    icon: '12',
    tint: 'amber',
    endpoint: 'https://api.dev/timeout',
    data: { value: 30000, unit: 'ms' }
  },
  retry: {
    id: 'retry',
    title: 'retry',
    fileBase: 'retry',
    icon: '✓',
    tint: 'violet',
    endpoint: 'https://api.dev/retry',
    data: { enabled: true }
  }
}

const messages = HERO_DEMO_MESSAGES

function isPlainObject(value: DemoValue): value is { [key: string]: DemoValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function createDemoData(nodeId: DemoNodeId): DemoValue {
  return JSON.parse(JSON.stringify(DEMO_NODES[nodeId].data)) as DemoValue
}

function fail(
  code: string,
  message: string,
  hintNode?: DemoNodeId
): { ok: false; error: DemoFormatIssue & { hintNode?: DemoNodeId } } {
  return { ok: false, error: hintNode ? { code, message, hintNode } : { code, message } }
}

/* ─── JSON ─────────────────────────────────────────── */
function serializeJson(data: DemoValue): DemoFormatResult {
  return { ok: true, text: `${JSON.stringify(data, null, 2)}\n`, warnings: [] }
}

/* ─── TS ───────────────────────────────────────────── */
function serializeTs(data: DemoValue): DemoFormatResult {
  const literal = JSON.stringify(data, null, 2)
  return {
    ok: true,
    text: `export const data = ${literal} as const\n\nexport type Nodo = typeof data\n\nexport default data\n`,
    warnings: []
  }
}

/* ─── TOML ─────────────────────────────────────────── */
const TOML_KEY = /^[A-Za-z0-9_-]+$/

function tomlKey(key: string): string {
  return TOML_KEY.test(key) ? key : JSON.stringify(key)
}

function tomlScalar(value: DemoValue): string | null {
  if (value === null) return null
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null
  if (Array.isArray(value)) {
    if (value.some((item) => Array.isArray(item) || isPlainObject(item))) return null
    const parts: string[] = []
    for (const item of value) {
      const part = tomlScalar(item)
      if (part !== null) parts.push(part)
    }
    return `[${parts.join(', ')}]`
  }
  return null
}

function serializeToml(data: DemoValue): DemoFormatResult {
  if (!isPlainObject(data)) {
    return fail('formato_no_representable', messages.tomlRoot, 'api-config')
  }

  const lines: string[] = []
  const warnings = new Map<string, DemoFormatIssue>()
  const addWarning = (code: string, message: string) => {
    if (!warnings.has(code)) warnings.set(code, { code, message })
  }

  const emitScalars = (table: { [key: string]: DemoValue }) => {
    for (const [key, value] of Object.entries(table)) {
      if (value === null) {
        addWarning('null_omitido', messages.tomlNull)
        continue
      }
      if (isPlainObject(value)) continue
      if (
        Array.isArray(value) &&
        value.some((item) => isPlainObject(item) || Array.isArray(item))
      ) {
        continue
      }
      const scalar = tomlScalar(value)
      if (scalar !== null) lines.push(`${tomlKey(key)} = ${scalar}`)
    }
  }

  const emitTable = (table: { [key: string]: DemoValue }, header: string[] | null) => {
    if (header) {
      if (lines.length > 0) lines.push('')
      lines.push(`[${header.map(tomlKey).join('.')}]`)
    }

    emitScalars(table)

    for (const [key, value] of Object.entries(table)) {
      if (isPlainObject(value)) {
        emitTable(value, header ? [...header, key] : [key])
      }
    }

    for (const [key, value] of Object.entries(table)) {
      if (!Array.isArray(value) || value.length === 0) continue
      if (!value.every((item) => isPlainObject(item))) continue
      const tablePath = header ? [...header, key] : [key]
      for (const item of value) {
        if (lines.length > 0) lines.push('')
        lines.push(`[[${tablePath.map(tomlKey).join('.')}]]`)
        for (const [entryKey, entryValue] of Object.entries(item as { [key: string]: DemoValue })) {
          if (entryValue === null) {
            addWarning('null_omitido', messages.tomlNull)
            continue
          }
          if (isPlainObject(entryValue) || Array.isArray(entryValue)) continue
          const scalar = tomlScalar(entryValue)
          if (scalar !== null) lines.push(`${tomlKey(entryKey)} = ${scalar}`)
        }
      }
    }
  }

  emitTable(data, null)
  const text = lines.length > 0 ? `${lines.join('\n')}\n` : ''
  return { ok: true, text, warnings: [...warnings.values()] }
}

/* ─── XML ──────────────────────────────────────────── */
function sanitizeXmlName(raw: string, fallback: string): { name: string; changed: boolean } {
  let name = ''
  for (const ch of raw) {
    if (name.length === 0) {
      name += /[A-Za-z_]/.test(ch) ? ch : '_'
    } else {
      name += /[A-Za-z0-9_.-]/.test(ch) ? ch : '_'
    }
  }
  if (!name) name = fallback
  return { name, changed: name !== raw }
}

function escapeXmlText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeXmlAttr(value: string): string {
  return escapeXmlText(value).replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function serializeXml(data: DemoValue, nodeName?: string): DemoFormatResult {
  const lines: string[] = []
  let sanitized = false

  const resolveTag = (raw: string, fallback: string): string => {
    const result = sanitizeXmlName(raw, fallback)
    if (result.changed) sanitized = true
    return result.name
  }

  const renderElement = (rawTag: string, value: DemoValue, indent: string) => {
    const tag = resolveTag(rawTag, 'nodo')

    if (Array.isArray(value)) {
      if (value.length === 0) {
        lines.push(`${indent}<${tag}></${tag}>`)
        return
      }
      lines.push(`${indent}<${tag}>`)
      for (const item of value) renderElement('item', item, `${indent}  `)
      lines.push(`${indent}</${tag}>`)
      return
    }

    if (isPlainObject(value)) {
      const attrs: string[] = []
      const children: [string, DemoValue][] = []
      let text: string | null = null

      for (const [key, child] of Object.entries(value)) {
        if (key.startsWith('@')) {
          if (child !== null && !isPlainObject(child) && !Array.isArray(child)) {
            const attrName = resolveTag(key.slice(1), 'attr')
            attrs.push(` ${attrName}="${escapeXmlAttr(String(child))}"`)
          }
          continue
        }
        if (key === '#text') {
          text = child === null ? '' : String(child)
          continue
        }
        children.push([key, child])
      }

      const attrText = attrs.join('')
      if (children.length === 0) {
        const body = text === null ? '' : escapeXmlText(text)
        lines.push(`${indent}<${tag}${attrText}>${body}</${tag}>`)
        return
      }

      lines.push(`${indent}<${tag}${attrText}>`)
      for (const [key, child] of children) {
        if (Array.isArray(child)) {
          if (child.length === 0) {
            renderElement(key, child, `${indent}  `)
          } else {
            for (const item of child) renderElement(key, item, `${indent}  `)
          }
        } else {
          renderElement(key, child, `${indent}  `)
        }
      }
      lines.push(`${indent}</${tag}>`)
      return
    }

    const body = value === null ? '' : escapeXmlText(String(value))
    lines.push(`${indent}<${tag}>${body}</${tag}>`)
  }

  renderElement(resolveTag(nodeName ?? 'nodo', 'nodo'), data, '')

  const warnings: DemoFormatIssue[] = [{ code: 'xml_tipos_como_texto', message: messages.xmlTypes }]
  if (sanitized) {
    warnings.push({ code: 'xml_nombres_saneados', message: messages.xmlSanitized })
  }

  return { ok: true, text: `${lines.join('\n')}\n`, warnings }
}

/* ─── CSV ──────────────────────────────────────────── */
function csvEscapeCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function serializeCsv(data: DemoValue): DemoFormatResult {
  if (!Array.isArray(data) || data.length === 0 || !data.every((row) => isPlainObject(row))) {
    return fail('formato_no_representable', messages.csvRoot, 'endpoints')
  }

  const rows = data as { [key: string]: DemoValue }[]
  const columns: string[] = []
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!columns.includes(key)) columns.push(key)
    }
  }

  let hasJsonCell = false
  const cellText = (value: DemoValue | undefined): string => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'string') return value
    if (typeof value === 'number' || typeof value === 'boolean') return String(value)
    hasJsonCell = true
    return JSON.stringify(value)
  }

  const lines = [columns.map(csvEscapeCell).join(',')]
  for (const row of rows) {
    lines.push(columns.map((column) => csvEscapeCell(cellText(row[column]))).join(','))
  }

  const warnings: DemoFormatIssue[] = hasJsonCell
    ? [{ code: 'celda_json', message: messages.csvJsonCell }]
    : []

  return { ok: true, text: `${lines.join('\n')}\n`, warnings }
}

/* ─── Entrada pública ──────────────────────────────── */
export function formatDemoData(
  data: DemoValue,
  format: DemoFormat,
  opts: { nodeName?: string } = {}
): DemoFormatResult {
  switch (format) {
    case 'json':
      return serializeJson(data)
    case 'toml':
      return serializeToml(data)
    case 'xml':
      return serializeXml(data, opts.nodeName)
    case 'csv':
      return serializeCsv(data)
    case 'ts':
      return serializeTs(data)
  }
}
