import { describe, expect, it } from 'vitest'
import { buildPostmanCollection } from './postman'
import { parseApiDocument, parseOpenApiDocument } from './export'
import type { ApiEndpoint } from './types'
import {
  buildOpenApiDocument,
  createApiExportBundle,
  parseApiExportBundle,
  type ApiExportSource
} from './export'

const api: ApiExportSource = {
  name: 'Pedidos API',
  slug: 'pedidos-api',
  description: 'Gestión de pedidos',
  corsOrigins: ['*'],
  rateLimitPerMin: 60
}

function endpoint(overrides: Partial<ApiEndpoint> = {}): ApiEndpoint {
  return {
    id: 'e1',
    apiId: 'a1',
    name: 'Obtener pedido',
    method: 'GET',
    path: '/pedidos/:id',
    input: {
      fields: [
        { name: 'id', in: 'path', type: 'string', required: true },
        { name: 'incluir', in: 'query', type: 'boolean', required: false, default: false }
      ]
    },
    steps: [
      {
        id: 'responder',
        name: 'Responder',
        type: 'response',
        config: { status: 200, body: { ok: true }, format: 'json' }
      }
    ],
    response: { status: 200, headers: {}, body: { ok: true }, format: 'json' },
    published: false,
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
    ...overrides
  }
}

describe('exportación e importación de APIs', () => {
  it('crea un bundle portable sin ids ni fechas y lo valida de vuelta', () => {
    const bundle = createApiExportBundle(api, [endpoint()])
    expect(bundle.kind).toBe('nodi-api')
    expect(bundle.version).toBe(1)
    expect(bundle.api).toEqual({
      name: 'Pedidos API',
      slug: 'pedidos-api',
      description: 'Gestión de pedidos',
      corsOrigins: ['*'],
      rateLimitPerMin: 60
    })
    expect(bundle.endpoints).toHaveLength(1)
    expect(bundle.endpoints[0]).not.toHaveProperty('id')
    expect(bundle.endpoints[0]).not.toHaveProperty('apiId')
    expect(bundle.endpoints[0]).not.toHaveProperty('createdAt')

    const parsed = parseApiExportBundle(JSON.stringify(bundle))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.value).toEqual(bundle)
  })

  it('rechaza JSON roto, clases incorrectas y campos inválidos', () => {
    expect(parseApiExportBundle('{roto')).toMatchObject({ ok: false })
    expect(parseApiExportBundle('{"kind":"otro","version":1}').ok).toBe(false)
    const invalid = createApiExportBundle(api, [endpoint()])
    const broken = JSON.stringify({ ...invalid, api: { ...invalid.api, slug: 'NO' } })
    const result = parseApiExportBundle(broken)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('slug')
  })

  it('genera OpenAPI 3.0.3 con parámetros, requestBody y respuestas', () => {
    const post = endpoint({
      id: 'e2',
      name: 'Crear pedido',
      method: 'POST',
      path: '/pedidos',
      input: {
        fields: [
          { name: 'cliente', in: 'body', type: 'string', required: true },
          { name: 'total', in: 'body', type: 'number', required: false }
        ]
      },
      response: { status: 201, headers: {}, body: [], format: 'json' }
    })
    const doc = buildOpenApiDocument(api, [endpoint(), post]) as {
      openapi: string
      info: { title: string }
      servers: Array<{ url: string }>
      paths: Record<string, Record<string, Record<string, unknown>>>
    }
    expect(doc.openapi).toBe('3.0.3')
    expect(doc.info.title).toBe('Pedidos API')
    expect(doc.servers).toEqual([{ url: '/api/d/pedidos-api' }])
    expect(Object.keys(doc.paths)).toEqual(['/pedidos/{id}', '/pedidos'])

    const getOp = doc.paths['/pedidos/{id}']?.get as {
      parameters: Array<Record<string, unknown>>
      responses: Record<string, unknown>
    }
    expect(getOp.parameters).toHaveLength(2)
    expect(getOp.parameters[0]).toMatchObject({ name: 'id', in: 'path', required: true })
    expect(getOp.responses['200']).toBeDefined()

    const postOp = doc.paths['/pedidos']?.post as {
      requestBody: { content: { 'application/json': { schema: Record<string, unknown> } } }
      responses: Record<string, unknown>
    }
    expect(postOp.requestBody.content['application/json'].schema).toMatchObject({
      type: 'object',
      required: ['cliente']
    })
    expect(postOp.responses['201']).toBeDefined()
  })
})

describe('colección Postman', () => {
  it('genera una colección v2.1 con variables, headers y cuerpo de ejemplo', () => {
    const post = endpoint({
      id: 'e2',
      name: 'Crear pedido',
      method: 'POST',
      path: '/pedidos',
      input: {
        fields: [
          { name: 'cliente', in: 'body', type: 'string', required: true },
          { name: 'prioridad', in: 'query', type: 'number', required: false }
        ]
      }
    })
    const collection = buildPostmanCollection(api, [endpoint(), post]) as {
      info: { schema: string; name: string }
      variable: Array<{ key: string; value: string }>
      item: Array<{
        name: string
        request: {
          method: string
          url: { raw: string; query?: Array<{ key: string }> }
          header: Array<{ key: string; value: string }>
          body?: { mode: string; raw: string }
        }
      }>
    }
    expect(collection.info.schema).toContain('collection/v2.1.0')
    expect(collection.variable).toEqual([{ key: 'baseUrl', value: '/api/d/pedidos-api' }])
    expect(collection.item).toHaveLength(2)
    expect(collection.item[0]?.request.method).toBe('GET')
    expect(collection.item[0]?.request.url.raw).toBe('{{baseUrl}}/pedidos/:id')
    expect(collection.item[1]?.request.method).toBe('POST')
    expect(collection.item[1]?.request.body?.mode).toBe('raw')
    expect(collection.item[1]?.request.url.query).toEqual([{ key: 'prioridad', value: '1' }])
  })
})

describe('importar OpenAPI', () => {
  it('convierte un OpenAPI 3 exportado por Nodi en bundle importable con métodos, entrada y respuesta', () => {
    const post = endpoint({
      id: 'e2',
      name: 'Crear pedido',
      method: 'POST',
      path: '/pedidos',
      input: {
        fields: [
          { name: 'cliente', in: 'body', type: 'string', required: true },
          { name: 'prioridad', in: 'query', type: 'number', required: false },
          { name: 'X-Token', in: 'header', type: 'string', required: true }
        ]
      },
      response: { status: 201, headers: {}, format: 'json', body: { ok: true } }
    })
    const doc = buildOpenApiDocument(api, [endpoint(), post])
    const parsed = parseOpenApiDocument(JSON.stringify(doc))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.api.name).toBe(api.name)
    expect(parsed.value.endpoints).toHaveLength(2)
    const getOne = parsed.value.endpoints.find((item) => item.method === 'GET')
    expect(getOne?.path).toBe('/pedidos/:id')
    expect(getOne?.input.fields.some((field) => field.in === 'path' && field.name === 'id')).toBe(
      true
    )
    const create = parsed.value.endpoints.find((item) => item.method === 'POST')
    expect(
      create?.input.fields.map(
        (field) => `${field.in}:${field.name}:${field.type}:${field.required}`
      )
    ).toEqual(
      expect.arrayContaining([
        'body:cliente:string:true',
        'query:prioridad:number:false',
        'header:X-Token:string:true'
      ])
    )
    expect(create?.response.status).toBe(201)
    expect(create?.response.body).toEqual({ ok: true })
    expect(create?.steps[0]?.type).toBe('response')
    expect(create?.steps[0]?.config.status).toBe(201)
  })

  it('detecta OpenAPI y backup de Nodi con parseApiDocument', () => {
    const doc = buildOpenApiDocument(api, [endpoint()])
    expect(parseApiDocument(JSON.stringify(doc)).ok).toBe(true)
    expect(parseApiDocument(JSON.stringify(createApiExportBundle(api, [endpoint()]))).ok).toBe(true)
    expect(parseApiDocument('{ roto').ok).toBe(false)
    expect(
      parseOpenApiDocument(
        JSON.stringify({ openapi: '3.0.3', info: { title: 'Vacía' }, paths: {} })
      ).ok
    ).toBe(false)
  })
})
