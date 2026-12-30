import { describe, expect, it } from 'vitest'
import { validateJsonSchema } from './json-schema'
import { createTemplateExport, parseTemplateExport } from './template-export'
import type { CustomTemplate } from './templates'

describe('validación con JSON Schema', () => {
  const schema = {
    type: 'object',
    required: ['nombre', 'edad'],
    additionalProperties: false,
    properties: {
      nombre: { type: 'string', minLength: 2, pattern: '^[A-Z]' },
      edad: { type: 'integer', minimum: 0, maximum: 120 },
      rol: { enum: ['admin', 'user'] },
      tags: { type: 'array', items: { type: 'string' }, maxItems: 2 }
    }
  }

  it('acepta datos válidos', () => {
    expect(
      validateJsonSchema({ nombre: 'Ana', edad: 30, rol: 'admin', tags: ['a', 'b'] }, schema)
    ).toEqual({ valid: true, issues: [] })
  })

  it('detecta obligatorios, tipos, rangos, patrones, enum, arrays y adicionales', () => {
    const result = validateJsonSchema(
      { nombre: 'ana', edad: 1.5, rol: 'root', tags: ['a', 2, 'extra'], extra: true },
      schema
    )
    expect(result.valid).toBe(false)
    const messages = result.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`)
    expect(messages.some((m) => m.startsWith('nombre:') && m.includes('patrón'))).toBe(true)
    expect(messages.some((m) => m.startsWith('edad:') && m.includes('integer'))).toBe(true)
    expect(messages.some((m) => m.startsWith('rol:') && m.includes('enum'))).toBe(true)
    expect(messages.some((m) => m.includes('tags.1'))).toBe(true)
    expect(messages.some((m) => m.includes('tags') && m.includes('2 elementos'))).toBe(true)
    expect(messages.some((m) => m.startsWith('extra:'))).toBe(true)
    expect(
      validateJsonSchema({ edad: 1 }, schema).issues.some((i) => i.path.join('.') === 'nombre')
    ).toBe(true)
  })

  it('valida raíces primitivas, uniones de tipo y esquemas inválidos', () => {
    expect(validateJsonSchema(5, { type: 'number' }).valid).toBe(true)
    expect(validateJsonSchema(5, { type: 'string' }).valid).toBe(false)
    expect(validateJsonSchema('x', { type: ['string', 'null'] }).valid).toBe(true)
    expect(validateJsonSchema(null, { type: ['string', 'null'] }).valid).toBe(true)
    expect(validateJsonSchema({}, null).valid).toBe(false)
    expect(
      validateJsonSchema(
        { a: 'x' },
        { type: 'object', properties: { a: { pattern: '[' } }, required: [] }
      ).issues[0]?.message
    ).toContain('Patrón')
    expect(
      validateJsonSchema([{ a: 'x' }], {
        type: 'array',
        items: [{ type: 'object', properties: { a: { type: 'number' } } }]
      }).valid
    ).toBe(false)
    expect(
      validateJsonSchema({ a: 1 }, { type: 'object', additionalProperties: { type: 'string' } })
        .valid
    ).toBe(false)
    expect(
      validateJsonSchema({ a: 1 }, { type: 'object', additionalProperties: { type: 'number' } })
        .valid
    ).toBe(true)
  })
})

describe('exportar e importar plantillas individuales', () => {
  const template: CustomTemplate = {
    id: 'custom_1',
    name: 'Mi plantilla',
    description: 'Descripción',
    format: 'json',
    category: 'personal',
    data: { a: 1 },
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z'
  }

  it('exporta con envoltura portable y reimporta', () => {
    const exported = createTemplateExport(template)
    expect(exported).toMatchObject({ kind: 'nodi-template', version: 1 })
    expect(parseTemplateExport(JSON.stringify(exported))).toEqual({
      ok: true,
      value: { name: 'Mi plantilla', description: 'Descripción', format: 'json', data: { a: 1 } }
    })
  })

  it('rechaza archivos inválidos', () => {
    expect(parseTemplateExport('{ roto').ok).toBe(false)
    expect(parseTemplateExport('{}').ok).toBe(false)
    expect(
      parseTemplateExport(JSON.stringify({ template: { name: '', format: 'json', data: {} } })).ok
    ).toBe(false)
  })
})
