import type { Path } from './types'
import { isValidIndex, isValidKey } from './value'

/** ¿Es un segmento de ruta válido? Las claves son strings; los índices, enteros ≥ 0. */
export function isValidSegment(segment: unknown): segment is string | number {
  if (typeof segment === 'string') return isValidKey(segment)
  if (typeof segment === 'number') return isValidIndex(segment)
  return false
}

export function isValidPath(path: Path): boolean {
  return path.every((segment) => isValidSegment(segment))
}

export function pathEquals(a: Path, b: Path): boolean {
  if (a.length !== b.length) return false
  return a.every((segment, index) => segment === b[index])
}

/** ¿`prefix` es un prefijo de `path` (incluido el caso igual)? */
export function isPathPrefix(prefix: Path, path: Path): boolean {
  if (prefix.length > path.length) return false
  return prefix.every((segment, index) => segment === path[index])
}

export function parentPath(path: Path): Path {
  return path.slice(0, -1)
}

export function lastSegment(path: Path): string | number | undefined {
  return path.length > 0 ? path[path.length - 1] : undefined
}

/**
 * Representación legible de una ruta: `api_config.endpoints[0].name`.
 * Solo para mensajes/UI; la navegación usa siempre el array `Path`.
 */
export function formatPath(path: Path): string {
  if (path.length === 0) return '$'
  let text = ''
  for (const segment of path) {
    if (typeof segment === 'number') {
      text += `[${segment}]`
    } else if (text.length === 0) {
      text += segment
    } else {
      text += `.${segment}`
    }
  }
  return text
}
