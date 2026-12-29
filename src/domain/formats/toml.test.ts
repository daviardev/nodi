import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DataValue } from '@/domain/node/types'
import { tomlCodec } from './toml'

const fixture = readFileSync(new URL('./__fixtures__/api-config.toml', import.meta.url), 'utf8')

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('codec TOML', () => {
  it('serializa y parsea objetos anidados, arreglos y [[tablas]]', () => {
    const data = {
      host: 'api.dev',
      port: 8443,
      ssl: true,
      endpoints: ['/users', '/posts'],
      nested: { retries: 3, tags: ['v1', 'beta'] },
      pedidos: [
        { id: 1, total: 10 },
        { id: 2, total: 20 }
      ]
    }
    const serialized = tomlCodec.serialize(deepFreeze(data))
    expect(serialized.ok).toBe(true)
    if (!serialized.ok) return
    expect(serialized.warnings).toEqual([])
    expect(serialized.text).toContain('[[pedidos]]')

    const parsed = tomlCodec.parse(serialized.text)
    expect(parsed).toEqual({ ok: true, data, warnings: [] })
  })

  it('parsea el fixture', () => {
    const parsed = tomlCodec.parse(fixture)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data).toEqual({
      host: 'api.dev',
      port: 8443,
      ssl: true,
      endpoints: ['/users', '/posts'],
      nested: { retries: 3, tags: ['v1', 'beta'] }
    })
  })

  it('rechaza raíces que no son objeto con formato_no_representable', () => {
    for (const root of [[1, 2], 'hola', 3, true, null] as DataValue[]) {
      const result = tomlCodec.serialize(root)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.code).toBe('formato_no_representable')
    }
  })

  it('omite null con aviso null_omitido en claves y arreglos', () => {
    const data = { host: 'api.dev', debug: null, list: [1, null, 2], nested: { vacio: null } }
    const result = tomlCodec.serialize(deepFreeze(data))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.text).not.toContain('debug')
    expect(result.text).not.toContain('vacio')
    const nulls = result.warnings.filter((item) => item.code === 'null_omitido')
    expect(nulls).toHaveLength(3)
    expect(nulls[0]?.path).toEqual(['debug'])
    expect(nulls[1]?.path).toEqual(['list', 1])
    expect(nulls[2]?.path).toEqual(['nested', 'vacio'])
    expect(nulls[0]?.message).toContain('null')

    const parsed = tomlCodec.parse(result.text)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.data).toEqual({ host: 'api.dev', list: [1, 2], nested: {} })
    }
  })

  it('convierte fechas TOML a strings', () => {
    const parsed = tomlCodec.parse('fecha = 2020-01-01\notra = 2020-01-01T10:00:00Z')
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const data = parsed.data as Record<string, DataValue>
    expect(typeof data.fecha).toBe('string')
    expect(typeof data.otra).toBe('string')
  })

  it('devuelve error tipado con TOML inválido', () => {
    const result = tomlCodec.parse('host = ')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('toml_invalido')
      expect(result.error.message).toContain('TOML')
    }
  })

  it('no muta la entrada al serializar', () => {
    const input = deepFreeze({ a: { b: [1, null, 2] } })
    const snapshot = JSON.stringify(input)
    tomlCodec.serialize(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })
})
