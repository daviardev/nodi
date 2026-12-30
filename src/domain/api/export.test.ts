import { describe, expect, it } from 'vitest'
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
