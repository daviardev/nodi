import type { DataValue } from '@/domain/node/types'
import type { FilterOp, StepResult } from './types'

export type ExpressionSegment = string | number

export interface ExpressionContext {
  request: unknown
  steps: Record<string, StepResult>
  secrets: Record<string, string>
  /** Variables del bucle activo (`item`, `index` y nombres personalizados). */
  loop?: Record<string, unknown>
}

export interface ExpressionResolution {
  value: unknown
  missing: boolean
  warnings: string[]
}

export interface ParsedExpressionPath {
  path: ExpressionSegment[]
  error?: string
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$-]*/

/** Parsea `steps.crear.output.items[0].id` a una lista de segmentos segura. */
export function parseExpressionPath(expression: string): ParsedExpressionPath {
  const source = expression.trim()
  if (source.length === 0) return { path: [], error: 'Expresión vacía.' }
  let index = 0
  const path: ExpressionSegment[] = []

  const skipSpaces = () => {
    while (index < source.length && /\s/.test(source[index] as string)) index += 1
  }

  const readIdentifier = (): string | null => {
    const match = IDENTIFIER.exec(source.slice(index))
    if (!match) return null
    index += match[0].length
    return match[0]
  }

  skipSpaces()
  const first = readIdentifier()
  if (!first) return { path: [], error: 'La expresión debe empezar por un nombre.' }
  path.push(first)

  for (;;) {
    skipSpaces()
    if (index >= source.length) break
    const char = source[index]
    if (char === '.') {
      index += 1
      skipSpaces()
      const part = readIdentifier()
      if (!part) return { path, error: 'Se esperaba un nombre después del punto.' }
      path.push(part)
      continue
    }
    if (char === '[') {
      index += 1
      skipSpaces()
      const quote = source[index]
      if (quote === '"' || quote === "'") {
        index += 1
        let value = ''
        let closed = false
        while (index < source.length) {
          const current = source[index] as string
          if (current === '\\') {
            const next = source[index + 1]
            if (next === undefined) break
            value += next
            index += 2
            continue
          }
          if (current === quote) {
            closed = true
            index += 1
            break
          }
          value += current
          index += 1
        }
        if (!closed) return { path, error: 'Cadena sin cerrar en la expresión.' }
        skipSpaces()
        if (source[index] !== ']') return { path, error: 'Falta «]» en la expresión.' }
        index += 1
        path.push(value)
        continue
      }
      const numberMatch = /^\d+/.exec(source.slice(index))
      if (numberMatch) {
        index += numberMatch[0].length
        skipSpaces()
        if (source[index] !== ']') return { path, error: 'Falta «]» en la expresión.' }
        index += 1
        path.push(Number(numberMatch[0]))
        continue
      }
      return { path, error: 'Índice no válido en la expresión.' }
    }
    return { path, error: `Carácter inesperado «${char ?? ''}» en la expresión.` }
  }

  return { path }
}

/** Busca una ruta solo en propiedades propias (nunca en el prototipo). */
export function getAtExpressionPath(
  root: unknown,
  path: ExpressionSegment[]
): { found: boolean; value: unknown } {
  let current: unknown = root
  for (const segment of path) {
    if (current === null || typeof current !== 'object') return { found: false, value: null }
    if (Array.isArray(current)) {
      if (typeof segment !== 'number') {
        if (segment === 'length') {
          current = current.length
          continue
        }
        return { found: false, value: null }
      }
      if (segment < 0 || segment >= current.length) return { found: false, value: null }
      current = current[segment]
      continue
    }
    if (!Object.prototype.hasOwnProperty.call(current, segment)) {
      return { found: false, value: null }
    }
    current = (current as Record<string, unknown>)[String(segment)]
  }
  return { found: true, value: current }
}

function rootForContext(context: ExpressionContext): Record<string, unknown> {
  return {
    request: context.request,
    steps: context.steps,
    secrets: context.secrets,
    loop: context.loop ?? {}
  }
}

export function resolveExpression(
  expression: string,
  context: ExpressionContext
): ExpressionResolution {
  const parsed = parseExpressionPath(expression)
  if (parsed.error) {
    return {
      value: null,
      missing: true,
      warnings: [`Expresión no válida «${expression}»: ${parsed.error}`]
    }
  }
  const first = parsed.path[0]
  const root = rootForContext(context)
  if (typeof first !== 'string' || !Object.prototype.hasOwnProperty.call(root, first)) {
    return {
      value: null,
      missing: true,
      warnings: [`No se encontró «${expression.trim()}»; se resolvió como null.`]
    }
  }
  const result = getAtExpressionPath(root, parsed.path)
  if (!result.found) {
    return {
      value: null,
      missing: true,
      warnings: [`No se encontró «${expression.trim()}»; se resolvió como null.`]
    }
  }
  return { value: result.value, missing: false, warnings: [] }
}

function exactExpressionInner(template: string): string | null {
  const trimmed = template.trim()
  if (!trimmed.startsWith('{{') || !trimmed.endsWith('}}')) return null
  const inner = trimmed.slice(2, -2)
  if (inner.includes('{{') || inner.includes('}}')) return null
  return inner
}

function stringifyForInterpolation(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

/** Resuelve un valor recursivamente: expresión exacta tipada o interpolación a texto. */
export function resolveValue(
  value: unknown,
  context: ExpressionContext
): { value: unknown; warnings: string[] } {
  if (typeof value === 'string') {
    const exact = exactExpressionInner(value)
    if (exact !== null) {
      const resolved = resolveExpression(exact, context)
      return { value: resolved.missing ? null : resolved.value, warnings: resolved.warnings }
    }
    const warnings: string[] = []
    const text = value.replace(/\{\{([^{}]*)\}\}/g, (_match, inner: string) => {
      const resolved = resolveExpression(inner, context)
      warnings.push(...resolved.warnings)
      return stringifyForInterpolation(resolved.value)
    })
    return { value: text, warnings }
  }

  if (Array.isArray(value)) {
    const warnings: string[] = []
    const items = value.map((item) => {
      const resolved = resolveValue(item, context)
      warnings.push(...resolved.warnings)
      return resolved.value
    })
    return { value: items, warnings }
  }

  if (typeof value === 'object' && value !== null) {
    const warnings: string[] = []
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      const resolved = resolveValue((value as Record<string, unknown>)[key], context)
      warnings.push(...resolved.warnings)
      result[key] = resolved.value
    }
    return { value: result, warnings }
  }

  return { value, warnings: [] }
}

/** Lista las expresiones `{{...}}` de un texto (incluye las inválidas). */
export function extractTemplateExpressions(text: string): string[] {
  const found: string[] = []
  const exact = exactExpressionInner(text)
  if (exact !== null) return [exact]
  for (const match of text.matchAll(/\{\{([^{}]*)\}\}/g)) found.push(match[1] as string)
  return found
}

export function deepEqualValues(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((item, index) => deepEqualValues(item, b[index]))
  }
  if (
    typeof a === 'object' &&
    a !== null &&
    typeof b === 'object' &&
    b !== null &&
    !Array.isArray(a) &&
    !Array.isArray(b)
  ) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    if (aKeys.length !== bKeys.length) return false
    return aKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        deepEqualValues((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
    )
  }
  return false
}

function fieldOf(value: unknown, field: string | undefined): unknown {
  if (field === undefined) return value
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.prototype.hasOwnProperty.call(value, field)
      ? (value as Record<string, unknown>)[field]
      : undefined
  }
  return undefined
}

/** Evalúa una condición/filtro compartido por `condition` y `transform.filter`. */
export function compareValues(left: unknown, op: FilterOp, right?: unknown): boolean {
  switch (op) {
    case 'eq':
      return deepEqualValues(left, right)
    case 'neq':
      return !deepEqualValues(left, right)
    case 'exists':
      return left !== null && left !== undefined
    case 'empty':
      if (left === null || left === undefined || left === '') return true
      if (Array.isArray(left)) return left.length === 0
      if (typeof left === 'object') return Object.keys(left as object).length === 0
      return false
    case 'contains': {
      if (typeof left === 'string') return left.includes(stringifyForInterpolation(right))
      if (Array.isArray(left)) return left.some((item) => deepEqualValues(item, right))
      return false
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const comparable =
        (typeof left === 'number' && typeof right === 'number') ||
        (typeof left === 'string' && typeof right === 'string')
      if (!comparable) return false
      const a = left as number | string
      const b = right as number | string
      if (op === 'gt') return a > b
      if (op === 'gte') return a >= b
      if (op === 'lt') return a < b
      return a <= b
    }
  }
}

export function compareFieldValue(
  item: unknown,
  field: string | undefined,
  op: FilterOp,
  value?: unknown
): boolean {
  const fieldValue = op === 'exists' || op === 'empty' ? fieldOf(item, field) : fieldOf(item, field)
  if (op === 'exists' || op === 'empty') return compareValues(fieldValue, op)
  return compareValues(fieldValue, op, value)
}

export function isDataValue(value: unknown): value is DataValue {
  if (value === null) return true
  if (typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.every(isDataValue)
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).every(isDataValue)
  }
  return false
}
