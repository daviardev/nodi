import { describe, expect, it } from 'vitest'
import { inferJsonSchema } from './json-schema-infer'
import { validateJsonSchema } from './json-schema'

describe('inferir JSON Schema desde un nodo', () => {
  it('infiere objetos, arreglos, tipos y requeridos', () => {
    const data = {
      nombre: 'Ana',
      edad: 30,
      precio: 10.5,
      activo: true,
      vacio: null,
      etiquetas: ['a', 'b'],
      items: [
        { id: 1, nombre: 'Uno' },
        { id: 2, nombre: 'Dos' }
      ]
    }
    const schema = inferJsonSchema(data)
    expect(schema).toMatchObject({
      type: 'object',
      required: ['nombre', 'edad', 'precio', 'activo', 'vacio', 'etiquetas', 'items'],
      properties: {
        nombre: { type: 'string' },
        edad: { type: 'integer' },
        precio: { type: 'number' },
        activo: { type: 'boolean' },
        vacio: { type: 'null' },
        etiquetas: { type: 'array', items: { type: 'string' } },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: { id: { type: 'integer' }, nombre: { type: 'string' } }
          }
        }
      }
    })
    expect(validateJsonSchema(data, schema).valid).toBe(true)
    expect(validateJsonSchema({ ...data, edad: 'x' }, schema).valid).toBe(false)
  })

  it('maneja arreglos vacíos, primitivos y objetos con campos variables', () => {
    expect(inferJsonSchema([])).toEqual({ type: 'array' })
    expect(inferJsonSchema([{ a: 1 }, { b: 'x' }])).toEqual({
      type: 'array',
      items: {
        type: 'object',
        properties: { a: { type: 'integer' }, b: { type: 'string' } }
      }
    })
    expect(inferJsonSchema('hola')).toEqual({ type: 'string' })
    expect(inferJsonSchema({})).toEqual({ type: 'object', properties: {} })
  })
})
