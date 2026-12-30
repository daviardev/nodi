import { describe, expect, it } from 'vitest'
import { validateFlow } from '@/domain/flows/validate'
import type { FlowStep, RunRequest } from '@/domain/flows/types'
import { runFlow } from '@/domain/flows/engine'
import { MemoryDataStore } from '@/runtime/data-store'
import { getTemplateById } from '@/domain/node/templates'
import {
  apiEndpointSchema,
  apiProjectSchema,
  apiSlugSchema,
  buildSamplePath,
  buildSampleRequest,
  endpointPathSchema,
  generateCrudEndpoints,
  matchEndpointRoute,
  matchPath,
  normalizeEndpointPath,
  slugifyResource,
  validateEndpointRequest,
  type ApiEndpoint,
  type EndpointInput,
  type NewApiEndpointInput
} from './index'

function fullEndpoint(input: NewApiEndpointInput, apiId = 'api-1'): ApiEndpoint {
  return {
    id: 'ep-1',
    apiId,
    name: input.name,
    method: input.method,
    path: input.path,
    input: input.input ?? { fields: [] },
    steps: input.steps ?? [],
    response: input.response ?? { status: 200, headers: {}, body: null, format: 'json' },
    published: input.published ?? false,
    createdAt: '2026-12-29T12:00:00.000Z',
    updatedAt: '2026-12-29T12:00:00.000Z'
  }
}

describe('schemas de API', () => {
  it('valida slugs, rutas y proyectos', () => {
    expect(apiSlugSchema.safeParse('pedidos-api').success).toBe(true)
    expect(apiSlugSchema.safeParse('ab').success).toBe(false)
    expect(apiSlugSchema.safeParse('Pedidos_API').success).toBe(false)
    expect(apiSlugSchema.safeParse('-mal').success).toBe(false)
    expect(endpointPathSchema.safeParse('/pedidos/:id').success).toBe(true)
    expect(endpointPathSchema.safeParse('pedidos').success).toBe(false)
    expect(endpointPathSchema.safeParse('/con espacio').success).toBe(false)

    const project = {
      id: 'api-1',
      name: 'Pedidos API',
      slug: 'pedidos-api',
      description: '',
      corsOrigins: ['*'],
      rateLimitPerMin: 60,
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z'
    }
    expect(apiProjectSchema.safeParse(project).success).toBe(true)
    expect(apiProjectSchema.safeParse({ ...project, slug: 'X' }).success).toBe(false)
  })

  it('valida endpoints con defaults de input y response', () => {
    const endpoint = {
      ...fullEndpoint({
        name: 'Listar',
        method: 'GET',
        path: '/pedidos',
        steps: [
          {
            id: 'resp',
            name: 'Resp',
            type: 'response',
            config: { status: 200, body: null, format: 'json' }
          }
        ]
      })
    }
    expect(apiEndpointSchema.safeParse(endpoint).success).toBe(true)
    const withDefaults = apiEndpointSchema.parse({
      ...endpoint,
      input: undefined,
      response: { status: 201 },
      steps: endpoint.steps
    })
    expect(withDefaults.input).toEqual({ fields: [] })
    expect(withDefaults.response.status).toBe(201)
    expect(withDefaults.response.body).toBeNull()
    expect(withDefaults.response.format).toBe('json')
  })
})

describe('matching de rutas', () => {
  it('normaliza y compara rutas con parámetros', () => {
    expect(normalizeEndpointPath('pedidos/')).toBe('/pedidos')
    expect(normalizeEndpointPath('/')).toBe('/')
    expect(matchPath('/pedidos', '/pedidos/')).toEqual({})
    expect(matchPath('/pedidos', '/pedidos/1')).toBeNull()
    expect(matchPath('/pedidos/:id', '/pedidos/42')).toEqual({ id: '42' })
    expect(matchPath('/pedidos/:id/items/:item', '/pedidos/42/items/7')).toEqual({
      id: '42',
      item: '7'
    })
    expect(matchPath('/pedidos/:id', '/pedidos/')).toBeNull()
    expect(matchPath('/', '/')).toEqual({})
  })

  it('decodifica parámetros y busca por método respetando published', () => {
    expect(matchPath('/a/:name', '/a/Ana%20L%C3%B3pez')).toEqual({ name: 'Ana López' })
    expect(matchPath('/a/:name', '/a/%ZZ')).toEqual({ name: '%ZZ' })

    const endpoints = [
      fullEndpoint({
        name: 'Listar',
        method: 'GET',
        path: '/pedidos',
        steps: [],
        published: true
      }),
      fullEndpoint({
        name: 'Crear',
        method: 'POST',
        path: '/pedidos',
        steps: [],
        published: true
      }),
      fullEndpoint({
        name: 'Oculto',
        method: 'GET',
        path: '/pedidos/:id',
        steps: [],
        published: false
      })
    ]
    expect(matchEndpointRoute(endpoints, 'get', '/pedidos')?.endpoint.name).toBe('Listar')
    expect(matchEndpointRoute(endpoints, 'POST', '/pedidos')?.endpoint.name).toBe('Crear')
    const published = matchEndpointRoute(endpoints, 'GET', '/pedidos/1', { onlyPublished: true })
    expect(published).toBeNull()
    const any = matchEndpointRoute(endpoints, 'GET', '/pedidos/1')
    expect(any?.endpoint.name).toBe('Oculto')
    expect(any?.params).toEqual({ id: '1' })
    expect(buildSamplePath('/pedidos/:id/items/:item', { id: '9' })).toBe('/pedidos/9/items/1')
    expect(buildSamplePath('/')).toBe('/')
  })
})

describe('validación de entrada del endpoint', () => {
  const input: EndpointInput = {
    fields: [
      { name: 'id', in: 'path', type: 'number', required: true },
      { name: 'estado', in: 'query', type: 'string', required: false, default: 'nuevo' },
      { name: 'limite', in: 'query', type: 'number', required: false },
      { name: 'x-token', in: 'header', type: 'string', required: true },
      { name: 'cliente', in: 'body', type: 'string', required: true },
      { name: 'total', in: 'body', type: 'number', required: false, default: 0 },
      { name: 'items', in: 'body', type: 'array', required: false }
    ]
  }

  it('valida y aplica defaults sin mutar la petición original', () => {
    const request = {
      params: { id: '42' },
      query: {},
      headers: { 'X-Token': 'abc' },
      body: { cliente: 'Ana' }
    }
    const result = validateEndpointRequest(input, request)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toEqual({
      params: { id: '42' },
      query: { estado: 'nuevo' },
      headers: { 'X-Token': 'abc' },
      body: { cliente: 'Ana', total: 0 }
    })
    expect(request.query).toEqual({})
    expect(request.body).toEqual({ cliente: 'Ana' })
  })

  it('acumula errores por campo para tipo, obligatorios y body no objeto', () => {
    const result = validateEndpointRequest(input, {
      params: { id: 'abc' },
      query: { limite: 'x' },
      headers: {},
      body: { total: 'no', items: {} }
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('invalid_input')
    const fields = result.issues.map((issue) => issue.field)
    expect(fields).toEqual(
      expect.arrayContaining(['id', 'limite', 'x-token', 'cliente', 'total', 'items'])
    )

    const badBody = validateEndpointRequest(input, {
      params: { id: '1' },
      query: {},
      headers: { 'x-token': 't' },
      body: 'texto'
    })
    expect(badBody.ok).toBe(false)
  })

  it('permite body opcional y construye muestras desde el input', () => {
    const optional: EndpointInput = {
      fields: [{ name: 'q', in: 'query', type: 'string', required: false }]
    }
    const ok = validateEndpointRequest(optional, {
      params: {},
      query: {},
      headers: {},
      body: undefined
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(ok.value.body).toBeUndefined()

    const sample = buildSampleRequest(input)
    expect(sample.params.id).toBe('1')
    expect(sample.query).toEqual({ estado: 'nuevo', limite: '1' })
    expect(sample.headers['x-token']).toBeTruthy()
    expect(sample.body).toEqual({ cliente: 'ejemplo_cliente', total: 0, items: [] })
  })
})

describe('generador CRUD', () => {
  const pedidos = getTemplateById('pedidos')
  if (!pedidos) throw new Error('Falta la plantilla pedidos')

  it('genera 5 endpoints válidos con flujos validados y referencias coherentes', () => {
    const draft = generateCrudEndpoints({ id: 'node-1', name: 'Pedidos', data: pedidos.data })
    expect(draft.resource).toBe('pedidos')
    expect(draft.suggestedName).toBe('Pedidos API')
    expect(draft.suggestedSlug).toBe('pedidos-api')
    expect(draft.endpoints.map((endpoint) => `${endpoint.method} ${endpoint.path}`)).toEqual([
      'GET /pedidos',
      'GET /pedidos/:id',
      'POST /pedidos',
      'PUT /pedidos/:id',
      'DELETE /pedidos/:id'
    ])
    for (const endpoint of draft.endpoints) {
      const parsed = apiEndpointSchema.safeParse(fullEndpoint(endpoint))
      expect(parsed.success, endpoint.path).toBe(true)
      const validation = validateFlow(endpoint.steps ?? [])
      expect(validation, endpoint.name).toEqual({ ok: true, issues: [] })
    }
    expect(slugifyResource('  Año / Gestión  ')).toBe('ano-gestion')
    expect(slugifyResource('')).toBe('recurso')
  })

  it('los flujos generados responden bien al ejecutarse en sandbox', async () => {
    const draft = generateCrudEndpoints({ id: 'node-1', name: 'Pedidos', data: pedidos.data })
    const byKey = Object.fromEntries(
      draft.endpoints.map((endpoint) => [`${endpoint.method} ${endpoint.path}`, endpoint])
    )
    let counter = 0
    const run = async (endpoint: NewApiEndpointInput, request: RunRequest) => {
      const data = new MemoryDataStore(
        { 'node-1': pedidos.data },
        { newId: () => `nuevo-${++counter}` }
      )
      return runFlow(endpoint.steps ?? [], {
        request,
        steps: {},
        data,
        secrets: {},
        fetch: (async () => {
          throw new Error('no used')
        }) as unknown as typeof fetch,
        now: () => new Date('2026-12-29T12:00:00.000Z'),
        newId: () => `nuevo-${++counter}`,
        limits: {
          maxSteps: 50,
          maxLoopIterations: 100,
          maxHttpCalls: 10,
          httpTimeoutMs: 10_000,
          totalTimeoutMs: 10_000,
          maxResponseBytes: 1024 * 1024
        }
      })
    }
    const baseRequest: RunRequest = {
      method: 'GET',
      path: '/',
      params: {},
      query: {},
      headers: {},
      body: undefined
    }

    const list = await run(byKey['GET /pedidos']!, baseRequest)
    expect(list.status).toBe(200)
    expect(Array.isArray(list.body) && list.body).toHaveLength(3)

    const one = await run(byKey['GET /pedidos/:id']!, {
      ...baseRequest,
      params: { id: '2' }
    })
    expect(one.status).toBe(200)
    expect(one.body).toMatchObject({ id: 2, cliente: 'Luis Pérez' })

    const missing = await run(byKey['GET /pedidos/:id']!, {
      ...baseRequest,
      params: { id: '999' }
    })
    expect(missing.status).toBe(404)
    expect(missing.body).toMatchObject({ error: { code: 'not_found' } })

    const created = await run(byKey['POST /pedidos']!, {
      ...baseRequest,
      method: 'POST',
      body: { cliente: 'Eva', producto: 'Ratón', cantidad: 1, total: 25, estado: 'nuevo' }
    })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ id: 'nuevo-1', cliente: 'Eva', total: 25 })

    const updated = await run(byKey['PUT /pedidos/:id']!, {
      ...baseRequest,
      method: 'PUT',
      params: { id: '1' },
      body: { estado: 'entregado' }
    })
    expect(updated.status).toBe(200)
    expect(updated.body).toMatchObject({ id: 1, estado: 'entregado' })

    const updateMissing = await run(byKey['PUT /pedidos/:id']!, {
      ...baseRequest,
      method: 'PUT',
      params: { id: '999' },
      body: { estado: 'entregado' }
    })
    expect(updateMissing.status).toBe(404)

    const deleted = await run(byKey['DELETE /pedidos/:id']!, {
      ...baseRequest,
      method: 'DELETE',
      params: { id: '3' }
    })
    expect(deleted.status).toBe(204)
    expect(deleted.body).toEqual({ deleted: true, id: 3 })

    const deleteMissing = await run(byKey['DELETE /pedidos/:id']!, {
      ...baseRequest,
      method: 'DELETE',
      params: { id: '999' }
    })
    expect(deleteMissing.status).toBe(404)
  })
})

// Referencia para tipar configuraciones en pruebas futuras.
export type { FlowStep }
