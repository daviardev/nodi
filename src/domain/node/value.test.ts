import { describe, expect, it } from 'vitest'
import {
  deepCloneValue,
  getValueType,
  hasOwnKey,
  isDataArray,
  isDataObject,
  isPlainObject,
  isValidIndex,
  isValidKey
} from './value'

describe('value helpers', () => {
  it('identifica objetos y arreglos de datos', () => {
    expect(isDataObject({ a: 1 })).toBe(true)
    expect(isDataObject([1])).toBe(false)
    expect(isDataObject(null)).toBe(false)
    expect(isDataArray([1])).toBe(true)
    expect(isDataArray({})).toBe(false)
    expect(isPlainObject({})).toBe(true)
    expect(isPlainObject(Object.create(null))).toBe(true)
    expect(isPlainObject(new Date())).toBe(false)
    expect(isPlainObject('x')).toBe(false)
  })

  it('clasifica tipos de valor', () => {
    expect(getValueType(null)).toBe('null')
    expect(getValueType(true)).toBe('boolean')
    expect(getValueType(1)).toBe('number')
    expect(getValueType('a')).toBe('string')
    expect(getValueType([])).toBe('array')
    expect(getValueType({})).toBe('object')
  })

  it('valida claves e índices', () => {
    expect(isValidKey('ok')).toBe(true)
    expect(isValidKey('mi clave')).toBe(true)
    expect(isValidKey('')).toBe(false)
    expect(isValidKey('__proto__')).toBe(false)
    expect(isValidKey('constructor')).toBe(false)
    expect(isValidKey('prototype')).toBe(false)
    expect(isValidIndex(0)).toBe(true)
    expect(isValidIndex(4)).toBe(true)
    expect(isValidIndex(-1)).toBe(false)
    expect(isValidIndex(1.2)).toBe(false)
    expect(hasOwnKey({ a: 1 }, 'a')).toBe(true)
    expect(hasOwnKey({ a: 1 }, 'b')).toBe(false)
  })

  it('clona en profundidad sin compartir referencias', () => {
    const original = { a: [1, { b: 2 }], c: 'x' }
    const copy = deepCloneValue(original)
    expect(copy).toEqual(original)
    expect(copy).not.toBe(original)
    expect(copy.a).not.toBe(original.a)
    expect(deepCloneValue(5)).toBe(5)
    expect(deepCloneValue(null)).toBe(null)
  })
})
