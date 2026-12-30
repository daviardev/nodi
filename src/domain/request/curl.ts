import { HTTP_METHODS, type BodyType, type KeyValueEntry, type RequestMethod } from './types'

export interface ParsedCurlRequest {
  method: RequestMethod
  url: string
  headers: KeyValueEntry[]
  body: { type: BodyType; content: string }
  auth: { type: 'none' } | { type: 'basic'; username: string; password: string }
  name: string
}

export type ParseCurlResult = { ok: true; value: ParsedCurlRequest } | { ok: false; error: string }

/** Tokeniza un comando tipo shell respetando comillas simples, dobles y escapes. */
export function tokenizeShell(input: string): string[] {
  const cleaned = input.replace(/\\\r?\n/g, ' ')
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null
  let started = false
  for (let index = 0; index < cleaned.length; index += 1) {
    const char = cleaned[index] as string
    if (quote) {
      if (char === quote) {
        quote = null
        continue
      }
      if (quote === '"' && char === '\\' && index + 1 < cleaned.length) {
        const next = cleaned[index + 1] as string
        if ('"\\$`'.includes(next)) {
          current += next
          index += 1
          continue
        }
      }
      current += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      started = true
      continue
    }
    if (char === '\\' && index + 1 < cleaned.length) {
      current += cleaned[index + 1]
      index += 1
      started = true
      continue
    }
    if (/\s/.test(char)) {
      if (started) {
        tokens.push(current)
        current = ''
        started = false
      }
      continue
    }
    current += char
    started = true
  }
  if (quote) return []
  if (started) tokens.push(current)
  return tokens
}

function parseHeader(raw: string): KeyValueEntry | null {
  const colon = raw.indexOf(':')
  if (colon <= 0) return null
  return {
    key: raw.slice(0, colon).trim(),
    value: raw.slice(colon + 1).trim(),
    enabled: true
  }
}

function looksJson(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.startsWith('{') || trimmed.startsWith('[')
}

/** Convierte un comando `curl` habitual en una petición del Playground. */
export function parseCurlCommand(input: string): ParseCurlResult {
  const tokens = tokenizeShell(input.trim())
  if (tokens.length === 0) return { ok: false, error: 'Pega un comando cURL.' }
  if ((tokens[0] ?? '').toLowerCase() !== 'curl') {
    return { ok: false, error: 'El comando debe empezar por curl.' }
  }

  let explicitMethod: string | null = null
  let url = ''
  const headers: KeyValueEntry[] = []
  const dataParts: string[] = []
  let explicitContentType = ''
  let user: { username: string; password: string } | null = null
  let name = ''

  const readValue = (index: number): { value: string; next: number } | null => {
    const value = tokens[index + 1]
    if (value === undefined) return null
    return { value, next: index + 2 }
  }

  let index = 1
  while (index < tokens.length) {
    const token = tokens[index] as string
    if (token === '-X' || token === '--request') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta el método después de -X.' }
      explicitMethod = read.value.toUpperCase()
      index = read.next
      continue
    }
    if (token === '--url') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta la URL después de --url.' }
      url = read.value
      index = read.next
      continue
    }
    if (token === '-H' || token === '--header') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta la cabecera después de -H.' }
      const header = parseHeader(read.value)
      if (header) {
        if (header.key.toLowerCase() === 'content-type') explicitContentType = header.value
        headers.push(header)
      }
      index = read.next
      continue
    }
    if (
      token === '-d' ||
      token === '--data' ||
      token === '--data-raw' ||
      token === '--data-binary' ||
      token === '--data-ascii' ||
      token === '--data-urlencode'
    ) {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta el cuerpo después de -d.' }
      dataParts.push(read.value)
      index = read.next
      continue
    }
    if (token === '-u' || token === '--user') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta usuario:contraseña después de -u.' }
      const separator = read.value.indexOf(':')
      user =
        separator === -1
          ? { username: read.value, password: '' }
          : { username: read.value.slice(0, separator), password: read.value.slice(separator + 1) }
      index = read.next
      continue
    }
    if (token === '-A' || token === '--user-agent') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta el valor de User-Agent.' }
      headers.push({ key: 'User-Agent', value: read.value, enabled: true })
      index = read.next
      continue
    }
    if (token === '-e' || token === '--referer') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta el valor de Referer.' }
      headers.push({ key: 'Referer', value: read.value, enabled: true })
      index = read.next
      continue
    }
    if (token === '-b' || token === '--cookie') {
      const read = readValue(index)
      if (!read) return { ok: false, error: 'Falta el valor de Cookie.' }
      headers.push({ key: 'Cookie', value: read.value, enabled: true })
      index = read.next
      continue
    }
    if (token === '-o' || token === '--output' || token === '-m' || token === '--max-time') {
      index += 2
      continue
    }
    if (token.startsWith('-')) {
      index += 1
      continue
    }
    if (!url) {
      url = token
      index += 1
      continue
    }
    index += 1
  }

  if (url.length === 0) return { ok: false, error: 'No se encontró una URL en el comando.' }
  if (!/^https?:\/\//i.test(url)) {
    if (url.startsWith('/') || url.startsWith('{{')) {
      /* ruta relativa o variable: se deja tal cual */
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(url)) {
      url = `https://${url}`
    } else {
      return { ok: false, error: 'La URL del comando no es válida.' }
    }
  }

  const methodCandidate = (explicitMethod ?? (dataParts.length > 0 ? 'POST' : 'GET')).toUpperCase()
  const method = (HTTP_METHODS as readonly string[]).includes(methodCandidate)
    ? (methodCandidate as RequestMethod)
    : 'GET'

  const content = dataParts.join('&')
  let bodyType: BodyType = 'none'
  if (dataParts.length > 0) {
    if (explicitContentType.toLowerCase().includes('json') || looksJson(content)) bodyType = 'json'
    else if (explicitContentType.toLowerCase().includes('x-www-form-urlencoded')) bodyType = 'form'
    else bodyType = 'text'
  }

  if (!name) {
    try {
      const parsed = new URL(url, 'http://nodi.local')
      const host = parsed.host === 'nodi.local' ? '' : parsed.host
      name = `cURL · ${host || parsed.pathname}`.slice(0, 80)
    } catch {
      name = 'Petición importada'
    }
  }

  return {
    ok: true,
    value: {
      method,
      url,
      headers,
      body: { type: bodyType, content },
      auth: user
        ? { type: 'basic', username: user.username, password: user.password }
        : { type: 'none' },
      name
    }
  }
}
