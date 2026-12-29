import { validateTree } from '@/domain/node/tree-ops'
import type { DataValue } from '@/domain/node/types'
import {
  FORMAT_ERROR_CODES,
  formatError,
  type FormatCodec,
  type ParseResult,
  type SerializeResult
} from './types'

/**
 * Codec TS: emite un módulo con `export const data = <literal> as const`,
 * `typeof` y `export default data`. El parser acepta solo literales con esa
 * forma (objetos, arreglos, cadenas, números, booleanos y null), sin eval,
 * sin expresiones, sin imports y sin comentarios.
 */

const VALID_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function formatKey(key: string): string {
  return VALID_IDENTIFIER.test(key) ? key : JSON.stringify(key)
}

function emitLiteral(value: DataValue, indent: string): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const childIndent = `${indent}  `
    const items = value.map((item) => `${childIndent}${emitLiteral(item, childIndent)}`)
    return `[\n${items.join(',\n')}\n${indent}]`
  }
  const keys = Object.keys(value)
  if (keys.length === 0) return '{}'
  const childIndent = `${indent}  `
  const entries = keys.map((key) => {
    const child = value[key] as DataValue
    return `${childIndent}${formatKey(key)}: ${emitLiteral(child, childIndent)}`
  })
  return `{\n${entries.join(',\n')}\n${indent}}`
}

/* ─── Tokenizador de literales ───────────────────────── */

type Token =
  | { type: 'ident'; value: string; pos: number }
  | { type: 'string'; value: string; pos: number }
  | { type: 'number'; value: number; pos: number }
  | { type: 'punct'; value: string; pos: number }

class TsLiteralError extends Error {
  constructor(
    message: string,
    readonly pos: number
  ) {
    super(message)
    this.name = 'TsLiteralError'
  }
}

function isIdentStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char) || char.charCodeAt(0) > 127
}

function isIdentPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char) || char.charCodeAt(0) > 127
}

function isWhitespace(char: string): boolean {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r'
}

function readString(text: string, start: number): { value: string; next: number } {
  const quote = text[start]
  let index = start + 1
  let value = ''

  while (index < text.length) {
    const char = text[index] as string
    if (char === quote) return { value, next: index + 1 }
    if (char === '\n' || char === '\r') {
      throw new TsLiteralError('Las cadenas no pueden contener saltos de línea sin escapar.', index)
    }
    if (char === '\\') {
      const escape = text[index + 1]
      if (escape === undefined) {
        throw new TsLiteralError('Secuencia de escape incompleta.', index)
      }
      const simple: Record<string, string> = {
        '"': '"',
        "'": "'",
        '\\': '\\',
        '/': '/',
        b: '\b',
        f: '\f',
        n: '\n',
        r: '\r',
        t: '\t'
      }
      if (Object.prototype.hasOwnProperty.call(simple, escape)) {
        value += simple[escape]
        index += 2
        continue
      }
      if (escape === 'u') {
        const hex = text.slice(index + 2, index + 6)
        if (!/^[0-9A-Fa-f]{4}$/.test(hex)) {
          throw new TsLiteralError('Escape \\u inválido.', index)
        }
        value += String.fromCharCode(Number.parseInt(hex, 16))
        index += 6
        continue
      }
      throw new TsLiteralError(`Escape no permitido: \\${escape}`, index)
    }
    value += char
    index += 1
  }

  throw new TsLiteralError('Cadena sin cerrar.', start)
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = []
  let index = 0

  while (index < text.length) {
    const char = text[index] as string
    if (isWhitespace(char)) {
      index += 1
      continue
    }
    if (char === '/' && (text[index + 1] === '/' || text[index + 1] === '*')) {
      throw new TsLiteralError('No se permiten comentarios en el módulo TS de datos.', index)
    }
    if (char === '"' || char === "'") {
      const string = readString(text, index)
      tokens.push({ type: 'string', value: string.value, pos: index })
      index = string.next
      continue
    }
    if (isIdentStart(char)) {
      const start = index
      index += 1
      while (index < text.length && isIdentPart(text[index] as string)) index += 1
      tokens.push({ type: 'ident', value: text.slice(start, index), pos: start })
      continue
    }
    if (char === '-' || (char >= '0' && char <= '9')) {
      const rest = text.slice(index)
      const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(rest)
      if (!match) throw new TsLiteralError('Número inválido.', index)
      const number = Number(match[0])
      if (!Number.isFinite(number)) {
        throw new TsLiteralError('Los números deben ser finitos.', index)
      }
      tokens.push({ type: 'number', value: number, pos: index })
      index += match[0].length
      continue
    }
    if ('{}[]:,=;'.includes(char)) {
      tokens.push({ type: 'punct', value: char, pos: index })
      index += 1
      continue
    }
    throw new TsLiteralError(`Carácter no permitido: ${char}`, index)
  }

  return tokens
}

/* ─── Parser de literales + módulo ───────────────────── */

interface ParsedValue {
  value: DataValue
  next: number
}

class LiteralModuleParser {
  private index = 0

  constructor(private readonly tokens: Token[]) {}

  private peek(): Token | undefined {
    return this.tokens[this.index]
  }

  private isIdent(token: Token | undefined, value: string): boolean {
    return token?.type === 'ident' && token.value === value
  }

  private isPunct(token: Token | undefined, value: string): boolean {
    return token?.type === 'punct' && token.value === value
  }

  private consume(): Token {
    const token = this.tokens[this.index]
    if (!token) throw new TsLiteralError('Fin inesperado del archivo.', 0)
    this.index += 1
    return token
  }

  private expectIdent(value: string): void {
    const token = this.consume()
    if (token.type !== 'ident' || token.value !== value) {
      throw new TsLiteralError(`Se esperaba «${value}».`, token.pos)
    }
  }

  private expectPunct(value: string): void {
    const token = this.consume()
    if (token.type !== 'punct' || token.value !== value) {
      throw new TsLiteralError(`Se esperaba «${value}».`, token.pos)
    }
  }

  private optionalPunct(value: string): void {
    if (this.isPunct(this.peek(), value)) this.index += 1
  }

  private parseValue(): ParsedValue {
    const token = this.peek()
    if (!token) throw new TsLiteralError('Se esperaba un literal.', 0)

    if (token.type === 'string' || token.type === 'number') {
      this.index += 1
      return { value: token.value, next: this.index }
    }
    if (token.type === 'ident') {
      if (token.value === 'true') {
        this.index += 1
        return { value: true, next: this.index }
      }
      if (token.value === 'false') {
        this.index += 1
        return { value: false, next: this.index }
      }
      if (token.value === 'null') {
        this.index += 1
        return { value: null, next: this.index }
      }
      throw new TsLiteralError(
        `Solo se admiten literales; «${token.value}» no es un literal permitido.`,
        token.pos
      )
    }
    if (this.isPunct(token, '{')) return this.parseObject()
    if (this.isPunct(token, '[')) return this.parseArray()
    throw new TsLiteralError(`Token inesperado «${token.value}».`, token.pos)
  }

  private parseObject(): ParsedValue {
    this.expectPunct('{')
    const object: Record<string, DataValue> = Object.create(null) as Record<string, DataValue>
    if (this.isPunct(this.peek(), '}')) {
      this.index += 1
      return { value: object, next: this.index }
    }

    for (;;) {
      const keyToken = this.consume()
      if (keyToken.type !== 'string' && keyToken.type !== 'ident') {
        throw new TsLiteralError(
          'Las claves de un objeto deben ser texto o identificadores.',
          keyToken.pos
        )
      }
      const key = keyToken.value
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        throw new TsLiteralError(`Clave duplicada: «${key}».`, keyToken.pos)
      }
      this.expectPunct(':')
      const value = this.parseValue()
      object[key] = value.value

      const next = this.peek()
      if (this.isPunct(next, '}')) {
        this.index += 1
        return { value: object as DataValue, next: this.index }
      }
      if (!this.isPunct(next, ',')) {
        throw new TsLiteralError('Se esperaba «,» o «}».', next?.pos ?? 0)
      }
      this.index += 1
      if (this.isPunct(this.peek(), '}')) {
        throw new TsLiteralError('No se permite coma final en los objetos.', next?.pos ?? 0)
      }
    }
  }

  private parseArray(): ParsedValue {
    this.expectPunct('[')
    const array: DataValue[] = []
    if (this.isPunct(this.peek(), ']')) {
      this.index += 1
      return { value: array, next: this.index }
    }

    for (;;) {
      array.push(this.parseValue().value)
      const next = this.peek()
      if (this.isPunct(next, ']')) {
        this.index += 1
        return { value: array, next: this.index }
      }
      if (!this.isPunct(next, ',')) {
        throw new TsLiteralError('Se esperaba «,» o «]».', next?.pos ?? 0)
      }
      this.index += 1
      if (this.isPunct(this.peek(), ']')) {
        throw new TsLiteralError('No se permite coma final en los arreglos.', next?.pos ?? 0)
      }
    }
  }

  private parseTailStatements(): void {
    while (this.index < this.tokens.length) {
      this.expectIdent('export')
      if (this.isIdent(this.peek(), 'type')) {
        this.index += 1
        this.expectIdent('Nodo')
        this.expectPunct('=')
        this.expectIdent('typeof')
        this.expectIdent('data')
        this.optionalPunct(';')
        continue
      }
      if (this.isIdent(this.peek(), 'default')) {
        this.index += 1
        this.expectIdent('data')
        this.optionalPunct(';')
        continue
      }
      const token = this.peek()
      throw new TsLiteralError(
        'Solo se admite «export type Nodo = typeof data» o «export default data».',
        token?.pos ?? 0
      )
    }
  }

  parseModule(): DataValue {
    const first = this.peek()
    if (!first) throw new TsLiteralError('El archivo TS está vacío.', 0)
    this.expectIdent('export')

    if (this.isIdent(this.peek(), 'const')) {
      this.index += 1
      this.expectIdent('data')
      this.expectPunct('=')
      const literal = this.parseValue()
      if (this.isIdent(this.peek(), 'as')) {
        this.index += 1
        this.expectIdent('const')
      }
      this.optionalPunct(';')
      this.parseTailStatements()
      return literal.value
    }

    if (this.isIdent(this.peek(), 'default')) {
      this.index += 1
      const literal = this.parseValue()
      if (this.isIdent(this.peek(), 'as')) {
        this.index += 1
        this.expectIdent('const')
      }
      this.optionalPunct(';')
      if (this.index < this.tokens.length) {
        const token = this.peek()
        throw new TsLiteralError('Contenido inesperado después del literal.', token?.pos ?? 0)
      }
      return literal.value
    }

    const token = this.peek()
    throw new TsLiteralError(
      'Forma no admitida: usa «export const data = <literal>» o «export default <literal>».',
      token?.pos ?? 0
    )
  }
}

function locate(text: string, pos: number): { line: number; column: number } {
  const before = text.slice(0, pos)
  const line = before.split('\n').length
  const column = pos - before.lastIndexOf('\n')
  return { line, column }
}

function parseTsModule(text: string): DataValue {
  const tokens = tokenize(text)
  return new LiteralModuleParser(tokens).parseModule()
}

export const tsCodec: FormatCodec = {
  id: 'ts',
  label: 'TS',
  extension: 'ts',
  mediaType: 'text/typescript',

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
    const literal = emitLiteral(validated.value, '')
    const text = [
      `export const data = ${literal} as const;`,
      'export type Nodo = typeof data;',
      'export default data;',
      ''
    ].join('\n')
    return { ok: true, text, warnings: [] }
  },

  parse(text): ParseResult {
    let raw: DataValue
    try {
      raw = parseTsModule(text)
    } catch (error) {
      if (error instanceof TsLiteralError) {
        const { line, column } = locate(text, error.pos)
        return {
          ok: false,
          error: formatError(
            FORMAT_ERROR_CODES.tsInvalid,
            `TS inválido (línea ${line}, columna ${column}): ${error.message}`
          )
        }
      }
      throw error
    }

    const validated = validateTree(raw)
    if (!validated.ok) {
      return {
        ok: false,
        error: formatError(
          FORMAT_ERROR_CODES.tsInvalid,
          validated.error.message,
          validated.error.path
        )
      }
    }
    return { ok: true, data: validated.value, warnings: [] }
  }
}
