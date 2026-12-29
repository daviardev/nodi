import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DataValue } from '@/domain/node/types'
import { jsonCodec } from './json'

const fixture = readFileSync(new URL('./__fixtures__/api-config.json', import.meta.url), 'utf8')

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('codec JSON', () => {
  it('serializa con indentación de 2 espacios y sin avisos', () => {
    const data = { a: 1, b: ['x', true, null] }
    const result = jsonCodec.serialize(deepFreeze(data))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.text).toBe(JSON.stringify(data, null, 2))
    expect(result.warnings).toEqual([])
  })

  it('parsea un fixture y hace ida y vuelta sin pérdidas', () => {
    const parsed = jsonCodec.parse(fixture)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.warnings).toEqual([])
    expect(parsed.data).toEqual({
      host: 'api.dev',
      port: 8443,
      ssl: true,
      endpoints: ['/users', '/posts'],
      nested: { retries: 3, tags: ['v1', 'beta'] }
    })

    const again = jsonCodec.serialize(parsed.data)
    expect(again.ok).toBe(true)
    if (again.ok) expect(jsonCodec.parse(again.text)).toEqual(parsed)
  })

  it('acepta cualquier valor JSON en la raíz', () => {
    for (const value of [null, true, 3, 'hola', [1, 2], { a: 1 }]) {
      const text = jsonCodec.serialize(value)
      expect(text.ok).toBe(true)
      if (!text.ok) continue
      const parsed = jsonCodec.parse(text.text)
      expect(parsed).toEqual({ ok: true, data: value, warnings: [] })
    }
  })

  it('devuelve error tipado con JSON inválido', () => {
    const result = jsonCodec.parse('{ no es json }')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('json_invalido')
  })

  it('rechaza árboles con claves prohibidas o números no finitos', () => {
    const parsed = jsonCodec.parse('{"__proto__": 1}')
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.error.code).toBe('json_invalido')

    const serialized = jsonCodec.serialize({ bad: Number.POSITIVE_INFINITY } as DataValue)
    expect(serialized.ok).toBe(false)
    if (!serialized.ok) expect(serialized.error.code).toBe('arbol_invalido')
  })

  it('no muta la entrada al serializar', () => {
    const input = deepFreeze({ a: [1, { b: 2 }] })
    const snapshot = JSON.stringify(input)
    jsonCodec.serialize(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })
})
