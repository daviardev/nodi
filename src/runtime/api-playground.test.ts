import { describe, expect, it } from 'vitest'
import { generateCrudEndpoints, type ApiEndpoint } from '@/domain/api'
import { cloneTemplateData, getTemplateById } from '@/domain/node/templates'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import type { PreparedRequest } from './request-runner'
import { buildLocalEndpointRequest, listLocalApis, resolveLocalApiCall } from './api-playground'

class MemoryStorage implements StorageLike {
  map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
}

async function seedApi() {
  let counter = 0
  const pad = (value: number) => String(value).padStart(12, '0')
  const adapter = new LocalStorageAdapter({
    storage: new MemoryStorage(),
    newId: () => `00000000-0000-4000-8000-${pad(++counter)}`,
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, counter))
  })
  const template = getTemplateById('pedidos')
  if (!template) throw new Error('Falta la plantilla pedidos')
  const node = await adapter.createNode({
    name: 'Pedidos',
    format: 'json',
    data: cloneTemplateData(template)
  })
  const draft = generateCrudEndpoints({ id: node.id, name: node.name, data: node.data })
  const api = await adapter.createApi({ name: 'Pedidos API', slug: 'pedidos-api' })
  const endpoints: ApiEndpoint[] = []
  for (const draftEndpoint of draft.endpoints) {
    endpoints.push(await adapter.createEndpoint(api.id, draftEndpoint))
  }
  return { adapter, api, endpoints, node }
}

function prepared(overrides: Partial<PreparedRequest> & { url: string }): PreparedRequest {
  return {
    method: 'GET',
    headers: {},
    body: undefined,
    missing: [],
    ...overrides
  }
}

const origin = 'http://localhost:4321'
const baseUrl = `${origin}/api/d/pedidos-api/pedidos`
const jsonHeaders = { 'Content-Type': 'application/json' }

describe('Playground contra APIs locales', () => {
  it('lista APIs locales y construye peticiones de ejemplo por endpoint', async () => {
    const { adapter, api, endpoints } = await seedApi()
    const entries = await listLocalApis(adapter)
    expect(entries).toHaveLength(1)
    expect(entries[0]?.api.slug).toBe('pedidos-api')
    expect(entries[0]?.endpoints).toHaveLength(5)

    const listEndpoint = endpoints.find(
      (item) => item.method === 'GET' && item.path === '/pedidos'
    )!
    const detailEndpoint = endpoints.find(
      (item) => item.method === 'GET' && item.path === '/pedidos/:id'
    )!
    const createEndpoint = endpoints.find((item) => item.method === 'POST')!

    expect(buildLocalEndpointRequest(api, listEndpoint)).toEqual({
      method: 'GET',
      url: '/api/d/pedidos-api/pedidos',
      headers: {},
      body: undefined
    })
    expect(buildLocalEndpointRequest(api, detailEndpoint).url).toBe('/api/d/pedidos-api/pedidos/1')

    const createTemplate = buildLocalEndpointRequest(api, createEndpoint)
    expect(createTemplate.method).toBe('POST')
    expect(createTemplate.url).toBe('/api/d/pedidos-api/pedidos')
    expect(createTemplate.body).toMatchObject({ cliente: 'Ana López', total: 59.9 })
  })

  it('ejecuta GET lista y detalle, POST, PUT y DELETE en sandbox con traza', async () => {
    const { adapter, node } = await seedApi()
    const options = { adapter, origin, now: () => 100 }

    const list = await resolveLocalApiCall(prepared({ url: baseUrl }), options)
    expect(list).toMatchObject({
      status: 200,
      statusText: 'OK',
      responseOk: true,
      contentType: 'application/json; charset=utf-8'
    })
    expect(JSON.parse(list!.bodyText)).toHaveLength(3)
    expect(list!.headersRecord['content-type']).toBe('application/json; charset=utf-8')
    expect(list!.local).toMatchObject({
      runtime: 'local',
      apiName: 'Pedidos API',
      apiSlug: 'pedidos-api',
      endpointName: 'Listar Pedidos',
      method: 'GET',
      path: '/pedidos',
      sandbox: true
    })
    expect(list!.local?.trace.map((entry) => entry.stepId)).toEqual(['listar', 'responder'])

    const detail = await resolveLocalApiCall(prepared({ url: `${baseUrl}/2` }), options)
    expect(detail?.status).toBe(200)
    expect(JSON.parse(detail!.bodyText)).toMatchObject({ id: 2, cliente: 'Luis Pérez' })

    const missing = await resolveLocalApiCall(prepared({ url: `${baseUrl}/999` }), options)
    expect(missing?.status).toBe(404)
    expect(JSON.parse(missing!.bodyText)).toMatchObject({ error: { code: 'not_found' } })

    const created = await resolveLocalApiCall(
      prepared({
        url: baseUrl,
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({
          cliente: 'Eva',
          producto: 'Ratón',
          cantidad: 1,
          total: 25,
          estado: 'nuevo'
        })
      }),
      options
    )
    expect(created?.status).toBe(201)
    expect(JSON.parse(created!.bodyText)).toMatchObject({ cliente: 'Eva', total: 25 })
    expect(created?.local?.trace.some((entry) => entry.stepId === 'crear')).toBe(true)

    const updated = await resolveLocalApiCall(
      prepared({
        url: `${baseUrl}/1`,
        method: 'PUT',
        headers: jsonHeaders,
        body: JSON.stringify({
          cliente: 'Ana López',
          producto: 'Auriculares inalámbricos',
          cantidad: 1,
          total: 59.9,
          estado: 'entregado'
        })
      }),
      options
    )
    expect(updated?.status).toBe(200)
    expect(JSON.parse(updated!.bodyText)).toMatchObject({ id: 1, estado: 'entregado' })

    const deleted = await resolveLocalApiCall(
      prepared({ url: `${baseUrl}/3`, method: 'DELETE' }),
      options
    )
    expect(deleted?.status).toBe(204)
    expect(deleted?.statusText).toBe('No Content')
    expect(JSON.parse(deleted!.bodyText)).toEqual({ deleted: true, id: 3 })

    // Sandbox: el nodo local no cambia tras POST/PUT/DELETE.
    expect((await adapter.getNode(node.id))?.data).toHaveLength(3)
  })

  it('pasa query y headers al flujo y valida la entrada', async () => {
    const { adapter, api, node } = await seedApi()
    await adapter.createEndpoint(api.id, {
      name: 'Echo',
      method: 'GET',
      path: '/echo/:id',
      input: {
        fields: [
          { name: 'id', in: 'path', type: 'string', required: true },
          { name: 'q', in: 'query', type: 'string', required: true },
          { name: 'x-token', in: 'header', type: 'string', required: true }
        ]
      },
      steps: [
        {
          id: 'armar',
          name: 'Armar',
          type: 'transform.set',
          config: {
            map: {
              id: '{{request.params.id}}',
              q: '{{request.query.q}}',
              token: '{{request.headers.x-token}}'
            }
          }
        },
        {
          id: 'responder',
          name: 'Responder',
          type: 'response',
          config: { status: 200, body: '{{steps.armar.output}}', format: 'json' }
        }
      ]
    })

    const ok = await resolveLocalApiCall(
      prepared({
        url: `${origin}/api/d/pedidos-api/echo/7?q=hola`,
        headers: { 'x-token': 'abc' }
      }),
      { adapter, origin, now: () => 10 }
    )
    expect(ok?.status).toBe(200)
    expect(JSON.parse(ok!.bodyText)).toEqual({
      id: '7',
      q: 'hola',
      token: 'abc'
    })

    const invalid = await resolveLocalApiCall(
      prepared({ url: `${origin}/api/d/pedidos-api/echo/7`, headers: { 'x-token': 'abc' } }),
      { adapter, origin, now: () => 10 }
    )
    expect(invalid?.status).toBe(400)
    expect(JSON.parse(invalid!.bodyText)).toMatchObject({ error: { code: 'invalid_input' } })

    // El nodo sigue intacto y la API original sigue teniendo 5 endpoints CRUD + echo.
    expect(await adapter.listEndpoints(api.id)).toHaveLength(6)
    expect((await adapter.getNode(node.id))?.data).toHaveLength(3)
  })

  it('responde 404/405/400 con errores JSON uniformes', async () => {
    const { adapter } = await seedApi()
    const options = { adapter, origin, now: () => 5 }

    const unknownApi = await resolveLocalApiCall(
      prepared({ url: `${origin}/api/d/no-existe/pedidos` }),
      options
    )
    expect(unknownApi?.status).toBe(404)
    expect(JSON.parse(unknownApi!.bodyText)).toEqual({
      error: {
        code: 'api_not_found',
        message: 'No existe una API local con slug «no-existe».'
      }
    })

    const unknownPath = await resolveLocalApiCall(
      prepared({ url: `${baseUrl}/extra/ruta` }),
      options
    )
    expect(unknownPath?.status).toBe(404)
    expect(JSON.parse(unknownPath!.bodyText)).toMatchObject({
      error: { code: 'endpoint_not_found' }
    })

    const wrongMethod = await resolveLocalApiCall(
      prepared({ url: `${baseUrl}/1`, method: 'PATCH' }),
      options
    )
    expect(wrongMethod?.status).toBe(405)
    expect(wrongMethod?.statusText).toBe('Method Not Allowed')
    const wrongBody = JSON.parse(wrongMethod!.bodyText) as {
      error: { code: string; message: string }
    }
    expect(wrongBody.error.code).toBe('method_not_allowed')
    expect(wrongBody.error.message).toContain('GET')

    const badJson = await resolveLocalApiCall(
      prepared({ url: baseUrl, method: 'POST', headers: jsonHeaders, body: '{mal' }),
      options
    )
    expect(badJson?.status).toBe(400)
    expect(JSON.parse(badJson!.bodyText)).toEqual({
      error: { code: 'invalid_input', message: 'El cuerpo no es un JSON válido.' }
    })
  })

  it('ignora URLs de otro origen o que no son de /api/d', async () => {
    const { adapter } = await seedApi()
    expect(
      await resolveLocalApiCall(prepared({ url: 'https://otro.dev/api/d/pedidos-api/pedidos' }), {
        adapter,
        origin
      })
    ).toBeNull()
    expect(
      await resolveLocalApiCall(prepared({ url: `${origin}/api/otra-cosa` }), {
        adapter,
        origin
      })
    ).toBeNull()
    const outsideOrigin = await resolveLocalApiCall(
      prepared({ url: 'https://otro.dev/api/d/pedidos-api/pedidos' }),
      { adapter }
    )
    // Sin origin explícito en entorno Node no hay location: se considera local.
    expect(outsideOrigin?.status).toBe(200)
  })
})
