import { describe, expect, it } from 'vitest'
import type { DataObject, DataValue } from '@/domain/node/types'
import {
  VALUE_TYPES,
  convertToType,
  countFields,
  deriveColumns,
  displayFieldCount,
  editorTypeOf,
  isTabularData,
  nextAvailableKey,
  pathKey
} from './tree-utils'

describe('tree-utils', () => {
  it('identifica tipos de editor', () => {
    expect(editorTypeOf('x')).toBe('string')
    expect(editorTypeOf(1)).toBe('number')
    expect(editorTypeOf(true)).toBe('boolean')
    expect(editorTypeOf(null)).toBe('null')
    expect(editorTypeOf([])).toBe('array')
    expect(editorTypeOf({})).toBe('object')
    expect(VALUE_TYPES).toEqual(['string', 'number', 'boolean', 'null', 'object', 'array'])
  })

  it('convierte entre todos los tipos sin lanzar excepciones', () => {
    expect(convertToType('texto', 'string' as const)).toBe('texto')
    expect(convertToType(42, 'string')).toBe('42')
    expect(convertToType(true, 'string')).toBe('true')
    expect(convertToType(null, 'string')).toBe('')
    expect(convertToType({ a: 1 }, 'string')).toBe('{"a":1}')

    expect(convertToType('12.5', 'number')).toBe(12.5)
    expect(convertToType('no', 'number')).toBe(0)
    expect(convertToType('', 'number')).toBe(0)
    expect(convertToType(true, 'number')).toBe(1)
    expect(convertToType(null, 'number')).toBe(0)
    const originalNumber = Number.POSITIVE_INFINITY
    expect(convertToType(originalNumber, 'number')).toBe(0)

    expect(convertToType('false', 'boolean')).toBe(false)
    expect(convertToType('0', 'boolean')).toBe(true)
    expect(convertToType('', 'boolean')).toBe(false)
    expect(convertToType(0, 'boolean')).toBe(false)
    expect(convertToType(3, 'boolean')).toBe(true)
    expect(convertToType(null, 'boolean')).toBe(false)

    expect(convertToType({ a: 1 }, 'object')).toEqual({ a: 1 })
    expect(convertToType([1], 'object')).toEqual({})

    expect(convertToType([1, 2], 'array')).toEqual([1, 2])
    expect(convertToType({ a: 1 }, 'array')).toEqual([])

    for (const value of ['x', 1, true, null, { a: 1 }, [1]] as DataValue[]) {
      expect(convertToType(value, 'null')).toBeNull()
    }
  })

  it('genera claves disponibles sin colisiones', () => {
    expect(nextAvailableKey({}, 'campo')).toBe('campo')
    expect(nextAvailableKey({ campo: 1 }, 'campo')).toBe('campo_2')
    expect(nextAvailableKey({ campo: 1, campo_2: 2 }, 'campo')).toBe('campo_3')
  })

  it('deriva columnas en orden de aparición y detecta datos tabulares', () => {
    const rows: DataObject[] = [
      { id: 1, nombre: 'Ana' },
      { nombre: 'Luis', activo: true, id: 2 },
      { id: 3, extra: 'x' }
    ]
    expect(deriveColumns(rows)).toEqual(['id', 'nombre', 'activo', 'extra'])
    expect(deriveColumns([])).toEqual([])

    expect(isTabularData(rows)).toBe(true)
    expect(isTabularData([])).toBe(true)
    expect(isTabularData([{ a: 1 }, 'x'])).toBe(false)
    expect(isTabularData({ a: 1 })).toBe(false)
    expect(isTabularData(null)).toBe(false)
  })

  it('cuenta campos anidados y claves de ruta estables', () => {
    expect(countFields({ a: 1, b: { c: 2, d: [3, 4] } })).toBe(6)
    expect(countFields([{ a: 1 }, {}])).toBe(3)
    expect(countFields('suelto')).toBe(0)
    expect(displayFieldCount('suelto')).toBe(1)
    expect(displayFieldCount({ a: 1 })).toBe(1)
    expect(displayFieldCount([])).toBe(0)
    expect(pathKey(['a', 0])).toBe('["a",0]')
    expect(pathKey([])).toBe('[]')
  })
})
