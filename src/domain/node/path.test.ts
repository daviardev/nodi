import { describe, expect, it } from 'vitest'
import {
  formatPath,
  isPathPrefix,
  isValidPath,
  isValidSegment,
  lastSegment,
  parentPath,
  pathEquals
} from './path'

describe('path helpers', () => {
  it('valida segmentos y rutas', () => {
    expect(isValidSegment('clave')).toBe(true)
    expect(isValidSegment('mi clave')).toBe(true)
    expect(isValidSegment('')).toBe(false)
    expect(isValidSegment('__proto__')).toBe(false)
    expect(isValidSegment(0)).toBe(true)
    expect(isValidSegment(3)).toBe(true)
    expect(isValidSegment(-1)).toBe(false)
    expect(isValidSegment(1.5)).toBe(false)
    expect(isValidSegment(Number.NaN)).toBe(false)
    expect(isValidSegment(true)).toBe(false)

    expect(isValidPath([])).toBe(true)
    expect(isValidPath(['a', 0, 'b'])).toBe(true)
    expect(isValidPath(['a', -2])).toBe(false)
  })

  it('compara rutas y prefijos', () => {
    expect(pathEquals(['a', 0], ['a', 0])).toBe(true)
    expect(pathEquals(['a', 0], ['a', 1])).toBe(false)
    expect(pathEquals(['a'], ['a', 0])).toBe(false)

    expect(isPathPrefix([], ['a'])).toBe(true)
    expect(isPathPrefix(['a'], ['a', 0])).toBe(true)
    expect(isPathPrefix(['a'], ['a'])).toBe(true)
    expect(isPathPrefix(['a', 0], ['a'])).toBe(false)
    expect(isPathPrefix(['b'], ['a', 0])).toBe(false)
  })

  it('obtiene padre, último segmento y representación legible', () => {
    expect(parentPath(['a', 0, 'b'])).toEqual(['a', 0])
    expect(parentPath([])).toEqual([])
    expect(lastSegment(['a', 0])).toBe(0)
    expect(lastSegment([])).toBeUndefined()

    expect(formatPath([])).toBe('$')
    expect(formatPath(['api_config'])).toBe('api_config')
    expect(formatPath(['api_config', 'endpoints', 0, 'name'])).toBe('api_config.endpoints[0].name')
    expect(formatPath([0, 'x'])).toBe('[0].x')
  })
})
