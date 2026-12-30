import { describe, expect, it } from 'vitest'
import { parseRequestsCollection } from './collection-import'
import { readJsonPath } from './json-path'
import { parsePostmanEnvironment } from './postman'

describe('json path para extraer variables', () => {
  const data = {
    token: 'abc',
    data: { items: [{ id: 7, 'nombre completo': 'Ana' }], vacio: null }
  }

  it('lee rutas con puntos, índices y corchetes', () => {
    expect(readJsonPath(data, 'token')).toEqual({ found: true, value: 'abc' })
    expect(readJsonPath(data, 'data.items[0].id')).toEqual({ found: true, value: 7 })
    expect(readJsonPath(data, '$.data.items[0]["nombre completo"]')).toEqual({
      found: true,
      value: 'Ana'
    })
    expect(readJsonPath(data, 'data.vacio')).toEqual({ found: true, value: null })
    expect(readJsonPath(data, 'data.items.0.id')).toEqual({ found: true, value: 7 })
  })

  it('devuelve found false si la ruta no existe o es inválida', () => {
    expect(readJsonPath(data, 'data.items[5].id').found).toBe(false)
    expect(readJsonPath(data, 'data.noExiste')).toEqual({ found: false, value: null })
    expect(readJsonPath(data, 'data.items[').found).toBe(false)
    expect(readJsonPath(data, '').found).toBe(false)
    expect(readJsonPath(null, 'a').found).toBe(false)
    expect(readJsonPath({ a: 1 }, 'a.b').found).toBe(false)
    expect(readJsonPath([1, 2], 'x').found).toBe(false)
  })
})

describe('entornos de Postman', () => {
  it('importa variables activas y marca las secretas', () => {
    const parsed = parsePostmanEnvironment(
      JSON.stringify({
        name: 'Local',
        values: [
          { key: 'baseUrl', value: 'https://api.ejemplo.dev', enabled: true, type: 'default' },
          { key: 'token', value: 'secreto', enabled: true, type: 'secret' },
          { key: 'off', value: 'x', enabled: false }
        ]
      })
    )
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.name).toBe('Local')
    expect(parsed.value.variables).toEqual([
      { key: 'baseUrl', value: 'https://api.ejemplo.dev', enabled: true },
      { key: 'token', value: 'secreto', enabled: true, secret: true }
    ])
  })

  it('rechaza JSON inválido o archivos que no son entornos', () => {
    expect(parsePostmanEnvironment('{ roto').ok).toBe(false)
    expect(parsePostmanEnvironment(JSON.stringify({ name: 'x' })).ok).toBe(false)
    expect(parsePostmanEnvironment(JSON.stringify({ values: [] })).ok).toBe(false)
    expect(parsePostmanEnvironment(JSON.stringify({ values: [{}] })).ok).toBe(false)
    expect(parsePostmanEnvironment(JSON.stringify({ values: [] })).ok).toBe(false)
    const unnamed = parsePostmanEnvironment(JSON.stringify({ values: [{ key: 'a', value: '1' }] }))
    expect(unnamed.ok && unnamed.value.name).toBe('Entorno importado')
  })
})

describe('importar OpenAPI como peticiones del Playground', () => {
  const doc = {
    openapi: '3.0.3',
    info: { title: 'Pedidos API' },
    servers: [{ url: 'https://api.ejemplo.dev' }],
    paths: {
      '/pedidos/{id}': {
        get: {
          summary: 'Obtener pedido',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'incluir', in: 'query', schema: { type: 'boolean' }, example: true },
            { name: 'X-Token', in: 'header', schema: { type: 'string' }, example: 'abc' }
          ],
          responses: { 200: { description: 'ok' } }
        }
      },
      '/pedidos': {
        post: {
          summary: 'Crear pedido',
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['cliente'],
                  properties: { cliente: { type: 'string' } }
                }
              }
            }
          },
          responses: { 201: { description: 'creado' } }
        }
      }
    }
  }

  it('convierte paths, query, headers y body en peticiones guardables', () => {
    const parsed = parseRequestsCollection(JSON.stringify(doc))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.name).toBe('Pedidos API')
    expect(parsed.value.requests).toHaveLength(2)
    const get = parsed.value.requests.find((request) => request.method === 'GET')
    expect(get).toMatchObject({
      name: 'Obtener pedido',
      method: 'GET',
      url: 'https://api.ejemplo.dev/pedidos/{{id}}',
      folder: 'OpenAPI · Pedidos API',
      params: [{ key: 'incluir', value: 'true', enabled: true }],
      headers: [{ key: 'X-Token', value: 'abc', enabled: true }],
      body: { type: 'none', content: '' }
    })
    const post = parsed.value.requests.find((request) => request.method === 'POST')
    expect(post).toMatchObject({ method: 'POST', url: 'https://api.ejemplo.dev/pedidos' })
    expect(post?.body?.type).toBe('json')
    expect(JSON.parse(post?.body?.content ?? '{}')).toEqual({ cliente: 'ejemplo_cliente' })
  })

  it('usa baseUrl relativa y rechaza JSON inválido', () => {
    const parsed = parseRequestsCollection(
      JSON.stringify({ ...doc, servers: [{ url: '/api/v1' }] })
    )
    expect(parsed.ok && parsed.value.requests[0]?.url).toBe('{{baseUrl}}/api/v1/pedidos/{{id}}')
    expect(parseRequestsCollection('{ roto').ok).toBe(false)
    expect(
      parseRequestsCollection(JSON.stringify({ openapi: '3.0.3', info: {}, paths: {} })).ok
    ).toBe(false)
  })
})
