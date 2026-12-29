import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DataValue } from '@/domain/node/types'
import { csvCodec, inferCsvValue } from './csv'

const fixture = readFileSync(new URL('./__fixtures__/usuarios.csv', import.meta.url), 'utf8')

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('inferCsvValue', () => {
  it('infiere números, booleanos y null', () => {
    expect(inferCsvValue('1', true)).toBe(1)
    expect(inferCsvValue('-2.5', true)).toBe(-2.5)
    expect(inferCsvValue('1e3', true)).toBe(1000)
    expect(inferCsvValue('true', true)).toBe(true)
    expect(inferCsvValue('false', true)).toBe(false)
    expect(inferCsvValue('', true)).toBeNull()
    expect(inferCsvValue('  null  ', true)).toBeNull()
    expect(inferCsvValue('001', true)).toBe('001')
    expect(inferCsvValue('hola', true)).toBe('hola')
    expect(inferCsvValue('  hola  ', true)).toBe('  hola  ')
  })

  it('no infiere tipos si inferTypes es false', () => {
    expect(inferCsvValue('1', false)).toBe('1')
    expect(inferCsvValue('true', false)).toBe('true')
    expect(inferCsvValue('', false)).toBe('')
  })
})

describe('codec CSV', () => {
  it('serializa arreglos de objetos con columnas en orden de aparición', () => {
    const data: DataValue = [
      { id: 1, nombre: 'Ana', activo: true },
      { id: 2, nombre: 'Luis', nota: 'hola' }
    ]
    const result = csvCodec.serialize(deepFreeze(data))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.warnings).toEqual([])
    expect(result.text).toBe('id,nombre,activo,nota\n1,Ana,true,\n2,Luis,,hola')
  })

  it('hace ida y vuelta de un arreglo de objetos', () => {
    const data = [
      { id: 1, nombre: 'Ana', activo: true, nota: null },
      { id: 2, nombre: 'Luis', activo: false, nota: 'Con comas, y comillas "especiales"' }
    ]
    const serialized = csvCodec.serialize(deepFreeze(data))
    expect(serialized.ok).toBe(true)
    if (!serialized.ok) return
    const parsed = csvCodec.parse(serialized.text)
    expect(parsed).toEqual({ ok: true, data, warnings: [] })
  })

  it('parsea el fixture con inferencia por defecto', () => {
    const parsed = csvCodec.parse(fixture)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.warnings).toEqual([])
    expect(parsed.data).toEqual([
      { id: 1, nombre: 'Ana', activo: true, nota: null },
      { id: 2, nombre: 'Luis', activo: false, nota: 'Con comas, y comillas "especiales"' },
      { id: 3, nombre: 'Marta', activo: true, nota: null }
    ])

    const withoutInfer = csvCodec.parse(fixture, { inferTypes: false })
    expect(withoutInfer.ok).toBe(true)
    if (withoutInfer.ok) {
      expect(withoutInfer.data).toEqual([
        { id: '1', nombre: 'Ana', activo: 'true', nota: '' },
        { id: '2', nombre: 'Luis', activo: 'false', nota: 'Con comas, y comillas "especiales"' },
        { id: '3', nombre: 'Marta', activo: 'true', nota: 'null' }
      ])
    }
  })

  it('serializa celdas anidadas como JSON con aviso celda_json', () => {
    const data = [{ id: 1, meta: { a: [1, 2] } }]
    const result = csvCodec.serialize(deepFreeze(data))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.text).toBe('id,meta\n1,"{""a"":[1,2]}"')
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toMatchObject({ code: 'celda_json', path: [0, 'meta'] })
  })

  it('rechaza raíces no tabulares con formato_no_representable', () => {
    for (const root of [{ a: 1 }, 'hola', 3, [1, 2], [{ a: 1 }, null]] as DataValue[]) {
      const result = csvCodec.serialize(root)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.code).toBe('formato_no_representable')
    }
  })

  it('serializa un arreglo vacío como texto vacío', () => {
    const result = csvCodec.serialize([])
    expect(result).toEqual({ ok: true, text: '', warnings: [] })
  })

  it('avisa de cabeceras duplicadas y error con CSV vacío o sin cabecera válida', () => {
    const duplicated = csvCodec.parse('a,a\n1,2')
    expect(duplicated.ok).toBe(true)
    if (duplicated.ok) {
      expect(duplicated.warnings[0]?.code).toBe('csv_cabecera_duplicada')
      expect(duplicated.data).toEqual([{ a: 2 }])
    }

    for (const text of ['', '   ']) {
      const result = csvCodec.parse(text)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.code).toBe('csv_invalido')
    }

    const emptyHeader = csvCodec.parse('a,,c\n1,2,3')
    expect(emptyHeader.ok).toBe(false)
    if (!emptyHeader.ok) expect(emptyHeader.error.code).toBe('csv_invalido')
  })

  it('no muta la entrada al serializar', () => {
    const input = deepFreeze([{ a: 1, b: { c: 2 } }])
    const snapshot = JSON.stringify(input)
    csvCodec.serialize(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })
})
