import { describe, expect, it, vi } from 'vitest'
import { generateCrudEndpoints } from '@/domain/api'
import { cloneTemplateData, getTemplateById } from '@/domain/node/templates'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import { createPlaygroundStore } from './playground'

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

async function setup() {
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
  const endpoints = []
  for (const draftEndpoint of draft.endpoints) {
    endpoints.push(await adapter.createEndpoint(api.id, draftEndpoint))
  }
  const fetchImpl = vi.fn(async () => new Response('{}'))
  const store = createPlaygroundStore({
    adapter,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    origin: 'http://localhost:3000'
  })
  await store.getState().init()
  return { adapter, api, endpoints, node, fetchImpl, store }
}

describe('Playground store: ejecución de APIs locales', () => {
  it('resuelve una URL /api/d/<slug>/... contra la API local sin usar fetch', async () => {
    const { fetchImpl, store, adapter, node } = await setup()
    expect(store.getState().localApis).toHaveLength(1)
    expect(store.getState().localApis[0]?.endpoints).toHaveLength(5)

    store.getState().updateCurrent({
      method: 'GET',
      url: 'http://localhost:3000/api/d/pedidos-api/pedidos'
    })
    await store.getState().send()
    const state = store.getState()
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(state.response?.status).toBe(200)
    expect(state.response?.bodyText).toContain('Ana López')
    expect(state.response?.local).toMatchObject({
      runtime: 'local',
      apiName: 'Pedidos API',
      endpointName: 'Listar Pedidos',
      sandbox: true
    })
    expect(state.history[0]).toMatchObject({ status: 200, local: true })
    expect((await adapter.getNode(node.id))?.data).toHaveLength(3)
  })

  it('carga endpoints locales con su método, URL y body de ejemplo y ejecuta CRUD', async () => {
    const { store, endpoints, fetchImpl } = await setup()
    const apiId = store.getState().localApis[0]!.api.id
    const byKey = Object.fromEntries(
      endpoints.map((endpoint) => [`${endpoint.method} ${endpoint.path}`, endpoint])
    )

    const loadedList = await store.getState().useLocalEndpoint(apiId, byKey['GET /pedidos']!.id)
    expect(loadedList).toBe(true)
    expect(store.getState().current).toMatchObject({
      method: 'GET',
      url: '/api/d/pedidos-api/pedidos',
      body: { type: 'none', content: '' }
    })
    await store.getState().send()
    expect(store.getState().response?.status).toBe(200)

    const loadedDetail = await store
      .getState()
      .useLocalEndpoint(apiId, byKey['GET /pedidos/:id']!.id)
    expect(loadedDetail).toBe(true)
    expect(store.getState().current.url).toBe('/api/d/pedidos-api/pedidos/1')
    await store.getState().send()
    expect(store.getState().response?.bodyText).toContain('Ana López')

    const loadedCreate = await store.getState().useLocalEndpoint(apiId, byKey['POST /pedidos']!.id)
    expect(loadedCreate).toBe(true)
    expect(store.getState().current.method).toBe('POST')
    expect(store.getState().current.url).toBe('/api/d/pedidos-api/pedidos')
    expect(store.getState().current.body.type).toBe('json')
    expect(store.getState().current.body.content).toContain('"cliente": "Ana López"')
    await store.getState().send()
    expect(store.getState().response?.status).toBe(201)
    expect(store.getState().response?.bodyText).toContain('"cliente": "Ana López"')
    expect(store.getState().response?.local?.endpointName).toBe('Crear Pedidos')

    const loadedUpdate = await store
      .getState()
      .useLocalEndpoint(apiId, byKey['PUT /pedidos/:id']!.id)
    expect(loadedUpdate).toBe(true)
    expect(store.getState().current.method).toBe('PUT')
    expect(store.getState().current.url).toBe('/api/d/pedidos-api/pedidos/1')
    expect(store.getState().current.body.content).toContain('"estado": "pagado"')
    await store.getState().send()
    expect(store.getState().response?.status).toBe(200)
    expect(store.getState().response?.bodyText).toContain('"id": 1')

    const loadedDelete = await store
      .getState()
      .useLocalEndpoint(apiId, byKey['DELETE /pedidos/:id']!.id)
    expect(loadedDelete).toBe(true)
    expect(store.getState().current.method).toBe('DELETE')
    expect(store.getState().current.body.type).toBe('none')
    await store.getState().send()
    expect(store.getState().response?.status).toBe(204)
    expect(store.getState().response?.bodyText).toContain('"deleted": true')

    expect(fetchImpl).not.toHaveBeenCalled()
    expect(await store.getState().useLocalEndpoint('no-existe', 'no-existe')).toBe(false)
  })

  it('devuelve 404 local para un slug inexistente y mantiene el fetch para URLs externas', async () => {
    const { store, fetchImpl } = await setup()
    store.getState().updateCurrent({
      method: 'GET',
      url: 'http://localhost:3000/api/d/desconocida/pedidos'
    })
    await store.getState().send()
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(store.getState().response?.status).toBe(404)
    expect(store.getState().response?.bodyText).toContain('api_not_found')

    store.getState().updateCurrent({ url: 'https://api.externa.dev/datos' })
    await store.getState().send()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(store.getState().response?.status).toBe(200)
    expect(store.getState().response?.local).toBeUndefined()
  })
})
