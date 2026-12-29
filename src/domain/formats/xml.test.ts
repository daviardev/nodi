import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DataValue } from '@/domain/node/types'
import { sanitizeXmlName, xmlCodec } from './xml'

const fixture = readFileSync(new URL('./__fixtures__/producto.xml', import.meta.url), 'utf8')

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('sanitizeXmlName', () => {
  it('deja intactos los nombres válidos y sanea el resto', () => {
    expect(sanitizeXmlName('api_config')).toEqual({ name: 'api_config', changed: false })
    expect(sanitizeXmlName('producto')).toEqual({ name: 'producto', changed: false })
    expect(sanitizeXmlName('mi clave')).toEqual({ name: 'mi_clave', changed: true })
    expect(sanitizeXmlName('1abc')).toEqual({ name: '_1abc', changed: true })
    expect(sanitizeXmlName('')).toEqual({ name: 'elemento', changed: true })
    expect(sanitizeXmlName('año')).toEqual({ name: 'a_o', changed: true })
  })
})

describe('codec XML', () => {
  it('serializa objetos con elemento raíz, atributos, texto, arreglos y null', () => {
    const data = {
      '@id': '42',
      '@moneda': 'EUR',
      nombre: 'Auriculares & "audio"',
      etiquetas: ['audio', 'oferta'],
      descripcion: null
    }
    const result = xmlCodec.serialize(deepFreeze(data), { nodeName: 'producto' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.warnings).toEqual([])
    expect(result.text).toBe(
      [
        '<producto id="42" moneda="EUR">',
        '  <nombre>Auriculares &amp; "audio"</nombre>',
        '  <etiquetas>audio</etiquetas>',
        '  <etiquetas>oferta</etiquetas>',
        '  <descripcion/>',
        '</producto>'
      ].join('\n')
    )
  })

  it('soporta #text con atributos y hace ida y vuelta de texto', () => {
    const result = xmlCodec.serialize(
      { '@lang': 'es', '#text': 'Hola <mundo>' },
      { nodeName: 'saludo' }
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.text).toBe('<saludo lang="es">Hola &lt;mundo&gt;</saludo>')

    const parsed = xmlCodec.parse(result.text)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.data).toEqual({ '@lang': 'es', '#text': 'Hola <mundo>' })
    }
  })

  it('parsea el fixture conservando atributos, #text y repetidos como arreglo', () => {
    const parsed = xmlCodec.parse(fixture)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data).toEqual({
      '@id': '42',
      '@moneda': 'EUR',
      nombre: 'Auriculares inalámbricos',
      precio: '59.9',
      disponible: 'true',
      etiquetas: { etiqueta: ['audio', 'oferta'] },
      descripcion: ''
    })
    expect(parsed.warnings.map((item) => item.code)).toEqual(['xml_tipos_como_texto'])
    expect(parsed.warnings[0]?.message).toContain('texto')
  })

  it('serializa raíces primitivas, null y arreglos', () => {
    const primitive = xmlCodec.serialize('hola', { nodeName: 'texto' })
    expect(primitive.ok && primitive.text).toBe('<texto>hola</texto>')
    const parsedPrimitive = xmlCodec.parse('<texto>hola</texto>')
    expect(parsedPrimitive.ok && parsedPrimitive.data).toBe('hola')

    const nullRoot = xmlCodec.serialize(null, { nodeName: 'vacio' })
    expect(nullRoot.ok && nullRoot.text).toBe('<vacio/>')

    const list = xmlCodec.serialize(['uno', 'dos'], { nodeName: 'lista' })
    expect(list.ok).toBe(true)
    if (!list.ok) return
    expect(list.text).toBe('<lista>\n  <item>uno</item>\n  <item>dos</item>\n</lista>')
    const parsedList = xmlCodec.parse(list.text)
    expect(parsedList.ok && parsedList.data).toEqual({ item: ['uno', 'dos'] })
  })

  it('sanea claves y raíz inválidas con aviso xml_nombres_saneados', () => {
    const data = { 'mi clave': 'x', '@mal atributo': 'v' }
    const result = xmlCodec.serialize(data, { nodeName: 'mi nodo' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.text).toContain('<mi_nodo')
    expect(result.text).toContain('<mi_clave>x</mi_clave>')
    expect(result.text).toContain('mal_atributo="v"')
    const warnings = result.warnings.filter((item) => item.code === 'xml_nombres_saneados')
    expect(warnings.length).toBeGreaterThanOrEqual(3)
    expect(warnings.some((item) => item.path?.join('.') === 'mi clave')).toBe(true)
  })

  it('usa «root» como nombre por defecto y devuelve árbol inválido como error', () => {
    const result = xmlCodec.serialize({ a: 'b' })
    expect(result.ok && result.text).toBe('<root>\n  <a>b</a>\n</root>')

    const invalid = xmlCodec.serialize({ a: Number.NaN } as DataValue)
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) expect(invalid.error.code).toBe('arbol_invalido')
  })

  it('devuelve errores tipados con XML vacío o con varios raíces', () => {
    for (const text of ['', '   ', '<a/><b/>']) {
      const result = xmlCodec.parse(text)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.code).toBe('xml_invalido')
    }
  })

  it('no muta la entrada al serializar', () => {
    const input = deepFreeze({ '@id': '1', lista: [{ a: 1 }, null], nombre: 'x' })
    const snapshot = JSON.stringify(input)
    xmlCodec.serialize(input, { nodeName: 'nodo' })
    expect(JSON.stringify(input)).toBe(snapshot)
  })
})
