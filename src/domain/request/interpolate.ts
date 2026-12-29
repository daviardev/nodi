import type {
  AuthConfig,
  Environment,
  EnvironmentVariable,
  KeyValueEntry,
  SavedRequest
} from './types'

export interface InterpolateStringResult {
  text: string
  missing: string[]
}

const VARIABLE_PATTERN = /\{\{\s*([^{}\s]+)\s*\}\}/g

/** Convierte variables de entorno/ sesión en un mapa nombre → valor. */
export function toVariablesMap(
  variables: EnvironmentVariable[] | Record<string, string>
): Record<string, string> {
  if (Array.isArray(variables)) {
    const map: Record<string, string> = {}
    for (const variable of variables) {
      if (variable.enabled === false) continue
      if (variable.key.length === 0) continue
      map[variable.key] = variable.value
    }
    return map
  }
  return { ...variables }
}

/** Variables de un entorno (no secretas) combinadas con variables de sesión. */
export function buildVariables(
  environment: Environment | null | undefined,
  sessionVariables: Record<string, string> = {}
): Record<string, string> {
  const map: Record<string, string> = {}
  if (environment) Object.assign(map, toVariablesMap(environment.variables))
  // Las variables de sesión pisan a las del entorno.
  Object.assign(map, sessionVariables)
  return map
}

/**
 * Sustituye `{{nombre}}` por el valor de `variables`. Las variables que faltan
 * se dejan tal cual y se devuelven en `missing` (sin duplicados). No interpola
 * recursivamente el valor sustituido.
 */
export function interpolateString(
  template: string,
  variables: Record<string, string>
): InterpolateStringResult {
  const missing: string[] = []
  const seen = new Set<string>()
  const text = template.replace(VARIABLE_PATTERN, (match, rawName: string) => {
    const name = rawName.trim()
    if (Object.prototype.hasOwnProperty.call(variables, name)) {
      return variables[name] as string
    }
    if (!seen.has(name)) {
      seen.add(name)
      missing.push(name)
    }
    return match
  })
  return { text, missing }
}

function interpolateEntries(
  entries: KeyValueEntry[],
  variables: Record<string, string>,
  missing: Set<string>
): KeyValueEntry[] {
  return entries.map((entry) => {
    if (!entry.enabled) return { ...entry }
    const key = interpolateString(entry.key, variables)
    const value = interpolateString(entry.value, variables)
    key.missing.forEach((name) => missing.add(name))
    value.missing.forEach((name) => missing.add(name))
    return { ...entry, key: key.text, value: value.text }
  })
}

function interpolateAuth(
  auth: AuthConfig,
  variables: Record<string, string>,
  missing: Set<string>
): AuthConfig {
  switch (auth.type) {
    case 'none':
      return { type: 'none' }
    case 'bearer': {
      const token = interpolateString(auth.token, variables)
      token.missing.forEach((name) => missing.add(name))
      return { type: 'bearer', token: token.text }
    }
    case 'basic': {
      const username = interpolateString(auth.username, variables)
      const password = interpolateString(auth.password, variables)
      username.missing.forEach((name) => missing.add(name))
      password.missing.forEach((name) => missing.add(name))
      return { type: 'basic', username: username.text, password: password.text }
    }
    case 'apiKey': {
      const key = interpolateString(auth.key, variables)
      const value = interpolateString(auth.value, variables)
      key.missing.forEach((name) => missing.add(name))
      value.missing.forEach((name) => missing.add(name))
      return { type: 'apiKey', key: key.text, value: value.text, in: auth.in }
    }
  }
}

/** Devuelve una copia de la petición con todas sus plantillas interpoladas. */
export function interpolateRequest(
  request: SavedRequest,
  variables: Record<string, string>
): { request: SavedRequest; missing: string[] } {
  const missing = new Set<string>()
  const url = interpolateString(request.url, variables)
  url.missing.forEach((name) => missing.add(name))

  const params = interpolateEntries(request.params, variables, missing)
  const headers = interpolateEntries(request.headers, variables, missing)
  const bodyContent = interpolateString(request.body.content, variables)
  bodyContent.missing.forEach((name) => missing.add(name))
  const auth = interpolateAuth(request.auth, variables, missing)

  return {
    request: {
      ...request,
      url: url.text,
      params,
      headers,
      body: { ...request.body, content: bodyContent.text },
      auth
    },
    missing: [...missing]
  }
}

/** Lista variables `{{...}}` usadas en una petición (útil para avisos). */
export function listRequestVariables(request: SavedRequest): string[] {
  const found = new Set<string>()
  const collect = (text: string) => {
    for (const match of text.matchAll(VARIABLE_PATTERN)) {
      const name = match[1]?.trim()
      if (name) found.add(name)
    }
  }
  collect(request.url)
  for (const entry of [...request.params, ...request.headers]) {
    collect(entry.key)
    collect(entry.value)
  }
  collect(request.body.content)
  const auth = request.auth
  if (auth.type === 'bearer') collect(auth.token)
  if (auth.type === 'basic') {
    collect(auth.username)
    collect(auth.password)
  }
  if (auth.type === 'apiKey') {
    collect(auth.key)
    collect(auth.value)
  }
  return [...found]
}
