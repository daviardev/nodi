import type { DataArray, DataObject, DataValue } from './types'

export type { DataObject, DataValue } from './types'

/** Claves reservadas del prototipo de JavaScript: nunca se aceptan en datos. */
export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype'
])

export type ValueType = 'null' | 'boolean' | 'number' | 'string' | 'array' | 'object'

export function isPlainObject(value: unknown): value is DataObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function isDataObject(value: DataValue): value is DataObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isDataArray(value: DataValue): value is DataArray {
  return Array.isArray(value)
}

export function getValueType(value: DataValue): ValueType {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value as 'boolean' | 'number' | 'string' | 'object'
}

export function hasOwnKey(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key)
}

export function isValidKey(key: string): boolean {
  return key.length > 0 && !FORBIDDEN_KEYS.has(key)
}

export function isValidIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0
}

/** Copia profunda de un árbol canónico (sin compartir referencias). */
export function deepCloneValue<T extends DataValue>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => deepCloneValue(item)) as T
  }
  if (isDataObject(value)) {
    const copy: DataObject = {}
    for (const key of Object.keys(value)) {
      copy[key] = deepCloneValue(value[key] as DataValue)
    }
    return copy as T
  }
  return value
}
