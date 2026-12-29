import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DataValue } from '@/domain/node/types'
import { tsCodec } from './ts'

const fixture = readFileSync(new URL('./__fixtures__/pedidos.ts', import.meta.url), 'utf8')
const badFixture = readFileSync(new URL('./__fixtures__/bad.ts', import.meta.url), 'utf8')

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('codec TS', () => {
  it('emite el módulo con export const, typeof y export default', () => {
    const data = {
      host: 'api.dev',
      'mi clave': 'sí',
      numeros: [1, -2.5, 1e3],
      vacio: {},
      lista: []
    }
    const result = tsCodec.serialize(deepFreeze(data))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.warnings).toEqual([])
    expect(result.text).toContain('export const data = {')
    expect(result.text).toContain('  host: "api.dev",')
    expect(result.text).toContain('  "mi clave": "sí",')
    expect(result.text).toContain('  vacio: {},')
    expect(result.text).toContain('  lista: []')
    expect(result.text).toContain('} as const;')
    expect(result.text).toContain('export type Nodo = typeof data;')
    expect(result.text).toContain('export default data;')
  })

  it('hace ida y vuelta sin pérdidas', () => {
    const data: DataValue = {
      pedidos: [
        { id: 1, cliente: 'Ana', total: 59.9, pagado: true, notas: null },
        { id: 2, cliente: 'Luis', total: 12, pagado: false, etiquetas: ['urgente', 'regalo'] }
      ],
      moneda: 'EUR'
    }
    const serialized = tsCodec.serialize(deepFreeze(data))
    expect(serialized.ok).toBe(true)
    if (!serialized.ok) return
    const parsed = tsCodec.parse(serialized.text)
    expect(parsed).toEqual({ ok: true, data, warnings: [] })
  })

  it('parsea el fixture generado por Nodi', () => {
    const parsed = tsCodec.parse(fixture)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data).toEqual({
      pedidos: [
        { id: 1, cliente: 'Ana', total: 59.9, pagado: true, notas: null },
        {
          id: 2,
          cliente: 'Luis',
          total: 12,
          pagado: false,
          'notas extra': ['urgente', 'regalo']
        }
      ],
      moneda: 'EUR'
    })
  })

  it('acepta literales con export default, comillas simples y escapes', () => {
    const cases: Array<[string, DataValue]> = [
      ['export default { a: 1, b: [true, false, null] }', { a: 1, b: [true, false, null] }],
      ["export default 'hola'", 'hola'],
      ['export default { \'clave con espacio\': "l\\n\\u00e9" }', { 'clave con espacio': 'l\né' }],
      ['export const data = {"a": -1.5e2}', { a: -150 }],
      ['export const data = [1, 2] as const; export default data;', [1, 2]]
    ]
    for (const [text, expected] of cases) {
      const parsed = tsCodec.parse(text)
      expect(parsed, text).toEqual({ ok: true, data: expected, warnings: [] })
    }
  })

  it('rechaza código arbitrario y sintaxis no generada sin lanzar excepciones', () => {
    const invalid = [
      '',
      'export const data = 1 + 2',
      'export const data = foo',
      'export const data = undefined',
      'export const data = NaN',
      'export const data = { a: 1, }',
      'export const data = [1, ]',
      'export const data = { a: 1, a: 2 }',
      'export const data = { "__proto__": 1 }',
      'export const data = 1e999',
      'export const data = 0x10',
      'export const data = `hola`',
      'export const data = { a: 1 } as any',
      "export const data = 'sin cerrar",
      'export const data = 1; console.log(data)',
      'export default data',
      'export default 1; export default 2',
      'import x from "x"; export const data = 1',
      'const data = 1',
      'export const otro = 1',
      badFixture
    ]
    for (const text of invalid) {
      const parsed = tsCodec.parse(text)
      expect(parsed.ok, text).toBe(false)
      if (parsed.ok) continue
      expect(parsed.error.code).toBe('ts_invalido')
      expect(parsed.error.message.length).toBeGreaterThan(0)
    }
  })

  it('rechaza árboles inválidos al serializar', () => {
    const result = tsCodec.serialize({ a: Number.NaN } as DataValue)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('arbol_invalido')
  })

  it('no muta la entrada al serializar', () => {
    const input = deepFreeze({ a: [1, { b: 'x' }], c: null })
    const snapshot = JSON.stringify(input)
    tsCodec.serialize(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })
})
