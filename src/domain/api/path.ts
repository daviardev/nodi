import type { ApiEndpoint } from './types'

export function normalizeEndpointPath(path: string): string {
  const trimmed = path.trim()
  if (trimmed === '' || trimmed === '/') return '/'
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withSlash.replace(/\/+$/, '') || '/'
}

function segmentsOf(path: string): string[] {
  return normalizeEndpointPath(path)
    .split('/')
    .filter((segment) => segment.length > 0)
}

/** Compara una ruta patrón (`/pedidos/:id`) con una ruta concreta. */
export function matchPath(pattern: string, concretePath: string): Record<string, string> | null {
  const patternSegments = segmentsOf(pattern)
  const concreteSegments = segmentsOf(concretePath)
  if (patternSegments.length !== concreteSegments.length) return null

  const params: Record<string, string> = {}
  for (let index = 0; index < patternSegments.length; index += 1) {
    const patternSegment = patternSegments[index] as string
    const concreteSegment = concreteSegments[index] as string
    if (patternSegment.startsWith(':')) {
      const name = patternSegment.slice(1)
      if (name.length === 0 || concreteSegment.length === 0) return null
      try {
        params[name] = decodeURIComponent(concreteSegment)
      } catch {
        params[name] = concreteSegment
      }
      continue
    }
    if (patternSegment !== concreteSegment) return null
  }
  return params
}

/** Busca el endpoint cuyo método y ruta coinciden (solo publicados si se pide). */
export function matchEndpointRoute(
  endpoints: ApiEndpoint[],
  method: string,
  concretePath: string,
  options: { onlyPublished?: boolean } = {}
): { endpoint: ApiEndpoint; params: Record<string, string> } | null {
  const upperMethod = method.toUpperCase()
  for (const endpoint of endpoints) {
    if (options.onlyPublished && !endpoint.published) continue
    if (endpoint.method !== upperMethod) continue
    const params = matchPath(endpoint.path, concretePath)
    if (params) return { endpoint, params }
  }
  return null
}

/** Sustituye los parámetros de una ruta por un valor de ejemplo para la UI. */
export function buildSamplePath(pattern: string, values: Record<string, string> = {}): string {
  const segments = segmentsOf(pattern).map((segment) => {
    if (!segment.startsWith(':')) return segment
    const name = segment.slice(1)
    return values[name] ?? '1'
  })
  return segments.length === 0 ? '/' : `/${segments.join('/')}`
}
