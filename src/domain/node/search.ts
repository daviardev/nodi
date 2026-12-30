import type { DataValue, Path } from './types'
import { isDataObject } from './value'

export interface TreeSearchMatch {
  path: Path
  kind: 'key' | 'value'
  text: string
}

export const SEARCH_MATCH_LIMIT = 500

function scalarText(value: DataValue): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return null
}

function walk(
  value: DataValue,
  path: Path,
  needle: string,
  keyNeedle: string,
  matches: TreeSearchMatch[]
): void {
  if (matches.length >= SEARCH_MATCH_LIMIT) return
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      walk(item, [...path, index], needle, keyNeedle, matches)
      if (matches.length >= SEARCH_MATCH_LIMIT) return
    })
    return
  }
  if (isDataObject(value)) {
    for (const key of Object.keys(value)) {
      const childPath: Path = [...path, key]
      if (key.toLowerCase().includes(needle)) {
        matches.push({ path: childPath, kind: 'key', text: key })
      }
      const child = value[key] as DataValue
      const text = scalarText(child)
      if (text !== null && text.toLowerCase().includes(needle)) {
        matches.push({ path: childPath, kind: 'value', text })
      }
      if (matches.length >= SEARCH_MATCH_LIMIT) return
      if (Array.isArray(child) || isDataObject(child)) {
        walk(child, childPath, needle, keyNeedle, matches)
      }
      if (matches.length >= SEARCH_MATCH_LIMIT) return
    }
    return
  }
  const text = scalarText(value)
  if (text !== null && text.toLowerCase().includes(needle)) {
    matches.push({ path, kind: 'value', text })
  }
}

/** Busca coincidencias (sin distinguir mayúsculas) en claves y valores escalares. */
export function searchTree(data: DataValue, query: string): TreeSearchMatch[] {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return []
  const matches: TreeSearchMatch[] = []
  if (!Array.isArray(data) && !isDataObject(data)) {
    const text = scalarText(data)
    if (text !== null && text.toLowerCase().includes(needle)) {
      matches.push({ path: [], kind: 'value', text })
    }
    return matches
  }
  walk(data, [], needle, needle, matches)
  return matches
}

/** Claves de ruta (JSON.stringify) de las coincidencias y todos sus ancestros. */
export function searchVisibleKeys(matches: readonly TreeSearchMatch[]): Set<string> {
  const keys = new Set<string>()
  for (const match of matches) {
    for (let index = 0; index <= match.path.length; index += 1) {
      keys.add(JSON.stringify(match.path.slice(0, index)))
    }
  }
  return keys
}

export function searchMatchKeys(matches: readonly TreeSearchMatch[]): Set<string> {
  return new Set(matches.map((match) => JSON.stringify(match.path)))
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function replaceString(
  text: string,
  pattern: RegExp,
  replacement: string
): { text: string; count: number } {
  let count = 0
  const next = text.replace(pattern, () => {
    count += 1
    return replacement
  })
  return { text: next, count }
}

function walkReplace(
  value: DataValue,
  pattern: RegExp,
  replacement: string
): { value: DataValue; count: number } {
  if (typeof value === 'string') {
    const result = replaceString(value, pattern, replacement)
    return { value: result.text, count: result.count }
  }
  if (Array.isArray(value)) {
    let count = 0
    const next = value.map((item) => {
      const result = walkReplace(item, pattern, replacement)
      count += result.count
      return result.value
    })
    return { value: next, count }
  }
  if (isDataObject(value)) {
    let count = 0
    const next: Record<string, DataValue> = {}
    for (const key of Object.keys(value)) {
      const result = walkReplace(value[key] as DataValue, pattern, replacement)
      count += result.count
      next[key] = result.value
    }
    return { value: next, count }
  }
  return { value, count: 0 }
}

/**
 * Reemplaza todas las apariciones de `query` (sin distinguir mayúsculas) en
 * valores de texto del árbol. No toca claves ni cambia tipos no string.
 */
export function replaceTreeStrings(
  data: DataValue,
  query: string,
  replacement: string
): { data: DataValue; count: number } {
  const trimmed = query.trim()
  if (trimmed.length === 0) return { data, count: 0 }
  const pattern = new RegExp(escapeRegExp(trimmed), 'gi')
  const result = walkReplace(data, pattern, replacement)
  return result.count === 0 ? { data, count: 0 } : { data: result.value, count: result.count }
}
