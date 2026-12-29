import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { getValueType, isDataObject, isPlainObject } from '@/domain/node/value'

export function pathKey(path: Path): string {
  return JSON.stringify(path)
}

export type EditorValueType = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array'

export const VALUE_TYPES: readonly EditorValueType[] = [
  'string',
  'number',
  'boolean',
  'null',
  'object',
  'array'
]

export function editorTypeOf(value: DataValue): EditorValueType {
  const type = getValueType(value)
  if (type === 'object') return 'object'
  if (type === 'array') return 'array'
  return type
}

/** Convierte un valor al tipo elegido en el selector de tipo del árbol. */
export function convertToType(value: DataValue, target: EditorValueType): DataValue {
  if (target === 'number' && typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }
  if (editorTypeOf(value) === target) return value

  if (target === 'null') return null
  if (target === 'string') {
    if (value === null) return ''
    if (typeof value === 'string') return value
    if (typeof value === 'number' || typeof value === 'boolean') return String(value)
    return JSON.stringify(value)
  }
  if (target === 'number') {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0
    if (typeof value === 'boolean') return value ? 1 : 0
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.length > 0) {
        const parsed = Number(trimmed)
        if (Number.isFinite(parsed)) return parsed
      }
    }
    return 0
  }
  if (target === 'boolean') {
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    if (typeof value === 'string') return value.length > 0 && value.trim().toLowerCase() !== 'false'
    return false
  }
  if (target === 'object') return isDataObject(value) ? value : {}
  return Array.isArray(value) ? value : []
}

export function nextAvailableKey(container: DataObject, base: string): string {
  if (!Object.prototype.hasOwnProperty.call(container, base)) return base
  let index = 2
  while (Object.prototype.hasOwnProperty.call(container, `${base}_${index}`)) index += 1
  return `${base}_${index}`
}

/** Columnas derivadas de un arreglo de objetos: unión de claves en orden de aparición. */
export function deriveColumns(rows: DataObject[]): string[] {
  const columns: string[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key)
        columns.push(key)
      }
    }
  }
  return columns
}

export function isTabularData(data: DataValue): data is DataObject[] {
  return Array.isArray(data) && data.every((item) => isPlainObject(item))
}

/** Número total de campos/entradas (claves de objeto e índices de arreglo). */
export function countFields(data: DataValue): number {
  if (Array.isArray(data)) {
    return data.reduce<number>((total, item) => total + 1 + countFields(item), 0)
  }
  if (isDataObject(data)) {
    return Object.keys(data).reduce<number>(
      (total, key) => total + 1 + countFields(data[key] as DataValue),
      0
    )
  }
  return 0
}

export function displayFieldCount(data: DataValue): number {
  const nested = countFields(data)
  return Array.isArray(data) || isDataObject(data) ? nested : 1
}
