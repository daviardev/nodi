import { describe, expect, it } from 'vitest'
import { parseFormat, serializeFormat } from '@/domain/formats'
import { BUILT_IN_TEMPLATES, cloneTemplateData, getTemplateById } from './templates'
import { nodeTemplateSchema, templateIdSchema } from './templates-schema'
import { validateTree } from './tree-ops'
import type { DataValue, FormatId } from './types'

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

describe('plantillas integradas', () => {
  it('incluye las 10 plantillas integradas con ids, formatos y categorías esperados', () => {
    expect(BUILT_IN_TEMPLATES.map((template) => template.id)).toEqual([
      'api_config',
      'usuarios',
      'producto',
      'settings',
      'tipos_pedido',
      'pedidos',
      'inventario',
      'clientes',
      'presupuesto',
      'tareas'
    ])
    const expectedFormats: Record<string, FormatId> = {
      api_config: 'json',
      usuarios: 'csv',
      producto: 'xml',
      settings: 'toml',
      tipos_pedido: 'ts',
      pedidos: 'json',
      inventario: 'csv',
      clientes: 'json',
      presupuesto: 'json',
      tareas: 'json'
    }
    for (const template of BUILT_IN_TEMPLATES) {
      expect(template.format).toBe(expectedFormats[template.id])
      expect(template.name.length).toBeGreaterThan(0)
      expect(template.description.length).toBeGreaterThan(0)
      expect(template.category.length).toBeGreaterThan(0)
      expect(templateIdSchema.safeParse(template.id).success).toBe(true)
    }
    const ids = BUILT_IN_TEMPLATES.map((template) => template.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('todas pasan el esquema Zod y el validador de árbol', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      const parsed = nodeTemplateSchema.safeParse(template)
      expect(parsed.success, template.id).toBe(true)
      expect(validateTree(template.data).ok, template.id).toBe(true)
    }
  })

  it('api_config es un objeto anidado con base, auth, límites y endpoints', () => {
    const template = getTemplateById('api_config')
    expect(template).toBeDefined()
    const data = template?.data as Record<string, unknown>
    expect(data.api).toMatchObject({ baseUrl: 'https://api.miapi.dev/v1' })
    expect(data.auth).toMatchObject({ type: 'api_key' })
    expect(data.rateLimit).toMatchObject({ perMinute: 60, enabled: true })
    expect(data.endpoints).toEqual(['/pedidos', '/clientes'])
  })

  it('usuarios es un arreglo de objetos con columnas uniformes', () => {
    const data = getTemplateById('usuarios')?.data
    expect(Array.isArray(data)).toBe(true)
    if (!Array.isArray(data)) return
    expect(data.length).toBeGreaterThanOrEqual(3)
    for (const row of data) {
      expect(Object.keys(row as object)).toEqual(['id', 'nombre', 'email', 'activo'])
    }
  })

  it('producto incluye atributos @ y etiquetas repetidas', () => {
    const data = getTemplateById('producto')?.data as Record<string, DataValue>
    expect(data['@id']).toBe('42')
    expect(data['@moneda']).toBe('EUR')
    expect(data.etiquetas).toEqual(['audio', 'oferta'])
    expect(data.descripcion).toEqual({
      '#text': 'Sonido de alta calidad con cancelación de ruido.'
    })
  })

  it('settings usa tablas TOML y tipos_pedido es un módulo TS literal', () => {
    const settings = getTemplateById('settings')?.data as Record<string, unknown>
    expect(settings.app).toMatchObject({ name: 'Nodi' })
    expect(settings.server).toMatchObject({ port: 4321 })

    const tipos = getTemplateById('tipos_pedido')?.data as Record<string, unknown>
    expect(tipos.estados).toContain('pagado')
    expect(tipos.pedido).toMatchObject({ pagado: true, notas: null })
  })

  it('pedidos es un arreglo de objetos con id en cada registro', () => {
    const data = getTemplateById('pedidos')?.data
    expect(Array.isArray(data)).toBe(true)
    if (!Array.isArray(data)) return
    expect(data.length).toBeGreaterThanOrEqual(3)
    for (const row of data) {
      expect(typeof (row as Record<string, unknown>).id).toBe('number')
      expect(typeof (row as Record<string, unknown>).cliente).toBe('string')
    }
  })

  it('cada plantilla se serializa en su formato sin errores ni mutar datos', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      const frozen = deepFreeze(template.data)
      const snapshot = JSON.stringify(frozen)
      const result = serializeFormat(template.format, frozen, { nodeName: template.id })
      expect(result.ok, template.id).toBe(true)
      if (!result.ok) continue
      expect(result.warnings, template.id).toEqual([])
      expect(result.text.length).toBeGreaterThan(0)
      expect(JSON.stringify(frozen)).toBe(snapshot)
    }
  })

  it('hace ida y vuelta exacta en JSON, TOML, CSV sin tipos raros, TS y JSON de pedidos', () => {
    const exactRoundTrip: FormatId[] = ['json', 'toml', 'ts']
    for (const format of exactRoundTrip) {
      for (const template of BUILT_IN_TEMPLATES.filter((item) => item.format === format)) {
        const text = serializeFormat(format, template.data, { nodeName: template.id })
        expect(text.ok, template.id).toBe(true)
        if (!text.ok) continue
        const parsed = parseFormat(format, text.text)
        expect(parsed, template.id).toEqual({ ok: true, data: template.data, warnings: [] })
      }
    }

    const users = getTemplateById('usuarios') as (typeof BUILT_IN_TEMPLATES)[number]
    const usersText = serializeFormat('csv', users.data)
    expect(usersText.ok).toBe(true)
    if (usersText.ok) {
      const parsed = parseFormat('csv', usersText.text)
      expect(parsed).toEqual({ ok: true, data: users.data, warnings: [] })
    }
  })

  it('la plantilla XML parsea de vuelta como texto con atributos y repetidos', () => {
    const product = getTemplateById('producto')
    expect(product).toBeDefined()
    if (!product) return
    const serialized = serializeFormat('xml', product.data, { nodeName: product.id })
    expect(serialized.ok).toBe(true)
    if (!serialized.ok) return
    expect(serialized.text).toContain('<producto id="42" moneda="EUR">')
    const parsed = parseFormat('xml', serialized.text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data).toMatchObject({
      '@id': '42',
      '@moneda': 'EUR',
      nombre: 'Auriculares inalámbricos',
      precio: '59.9',
      disponible: 'true',
      etiquetas: ['audio', 'oferta']
    })
    expect(parsed.warnings[0]?.code).toBe('xml_tipos_como_texto')
  })

  it('getTemplateById devuelve undefined para ids desconocidos', () => {
    expect(getTemplateById('no_existe')).toBeUndefined()
  })

  it('cloneTemplateData devuelve una copia profunda independiente', () => {
    const template = getTemplateById('api_config')
    expect(template).toBeDefined()
    if (!template) return
    const copy = cloneTemplateData(template) as Record<string, unknown>
    expect(copy).toEqual(template.data)
    expect(copy).not.toBe(template.data)
    expect(copy.api).not.toBe((template.data as Record<string, unknown>).api)
    ;(copy.api as Record<string, unknown>).name = 'Cambiada'
    expect((template.data as Record<string, Record<string, unknown>>).api?.name).toBe('Mi API')
  })

  it('el esquema rechaza plantillas mal formadas', () => {
    const base = BUILT_IN_TEMPLATES[0]
    expect(base).toBeDefined()
    if (!base) return

    expect(nodeTemplateSchema.safeParse({ ...base, id: 'Mayúsculas' }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, id: 'x' }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, name: ' ' }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, format: 'yaml' }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, category: 'otra' }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, data: { bad: Number.NaN } }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ ...base, data: { '': 1 } }).success).toBe(false)
    expect(nodeTemplateSchema.safeParse({ id: base.id }).success).toBe(false)
  })
})
