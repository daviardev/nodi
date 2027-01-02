import { describe, expect, it } from 'vitest'
import { cloneTemplateData, getTemplateById } from '@/domain/node/templates'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import { createApisStore, makeUniqueApiSlug } from './apis'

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

function makeAdapter(storage = new MemoryStorage()) {
  let counter = 0
  const pad = (value: number) => String(value).padStart(12, '0')
  const adapter = new LocalStorageAdapter({
    storage,
    newId: () => `00000000-0000-4000-8000-${pad(++counter)}`,
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, counter))
  })
  return { adapter, storage }
}

async function seedPedidos(adapter: LocalStorageAdapter) {
  const template = getTemplateById('pedidos')
  if (!template) throw new Error('Falta la plantilla pedidos')
  return adapter.createNode({
    name: 'Pedidos',
    format: 'json',
    data: cloneTemplateData(template)
  })
}

describe('makeUniqueApiSlug', () => {
  it('normaliza, acorta y evita colisiones', () => {
    expect(makeUniqueApiSlug('Pedidos API', [])).toBe('pedidos-api')
    expect(makeUniqueApiSlug('Pedidos API', ['pedidos-api'])).toBe('pedidos-api-2')
    expect(makeUniqueApiSlug('Pedidos API', ['pedidos-api', 'pedidos-api-2'])).toBe('pedidos-api-3')
    expect(makeUniqueApiSlug('x', [])).toBe('x-api')
    expect(makeUniqueApiSlug('a'.repeat(60), []).length).toBeLessThanOrEqual(40)
  })
})

describe('store de APIs (modo local)', () => {
  it('crea, duplica, actualiza y elimina APIs con slug único', async () => {
    const { adapter } = makeAdapter()
    const store = createApisStore({ adapter })
    await store.getState().init()
    expect(store.getState().status).toBe('ready')
    expect(store.getState().apis).toEqual([])

    const created = await store.getState().createApi({
      name: 'Pedidos API',
      slug: 'pedidos-api'
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    expect(store.getState().apis).toHaveLength(1)

    const taken = await store.getState().createApi({ name: 'Otra', slug: 'pedidos-api' })
    expect(taken.ok).toBe(false)
    if (!taken.ok) expect(taken.code).toBe('slug_taken')

    await store.getState().loadApi(created.value.id)
    expect(store.getState().currentApi?.slug).toBe('pedidos-api')

    const updated = await store.getState().updateApi(created.value.id, { name: 'Pedidos v2' })
    expect(updated.ok && updated.value.name).toBe('Pedidos v2')

    const endpoint = await store.getState().createEndpoint(created.value.id, {
      name: 'Listar',
      method: 'GET',
      path: '/pedidos'
    })
    expect(endpoint.ok).toBe(true)
    if (!endpoint.ok) return
    expect(store.getState().currentApi?.endpoints).toHaveLength(1)

    const duplicatedEndpoint = await store
      .getState()
      .duplicateEndpoint(created.value.id, endpoint.value.id)
    expect(duplicatedEndpoint.ok && duplicatedEndpoint.value.path).toBe('/pedidos/copia')

    const duplicatedApi = await store.getState().duplicateApi(created.value.id)
    expect(duplicatedApi.ok).toBe(true)
    if (!duplicatedApi.ok) return
    expect(duplicatedApi.value.slug).toBe('pedidos-api-copia')
    expect(duplicatedApi.value.endpoints).toHaveLength(2)
    expect(store.getState().apis).toHaveLength(2)

    const removed = await store.getState().deleteApi(duplicatedApi.value.id)
    expect(removed.ok).toBe(true)
    expect(store.getState().apis).toHaveLength(1)

    const missing = await store.getState().updateApi('no-existe', { name: 'X' })
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.code).toBe('node_not_found')
  })

  it('genera un CRUD de 5 endpoints desde un nodo y los ejecuta en local', async () => {
    const { adapter } = makeAdapter()
    const node = await seedPedidos(adapter)
    const store = createApisStore({ adapter })
    await store.getState().init()
    expect(store.getState().nodes).toHaveLength(1)

    const generated = await store.getState().generateCrud(node.id)
    expect(generated.ok).toBe(true)
    if (!generated.ok) return
    expect(generated.value.slug).toBe('pedidos-api')
    expect(generated.value.endpoints.map((item) => `${item.method} ${item.path}`)).toEqual([
      'GET /pedidos',
      'GET /pedidos/:id',
      'POST /pedidos',
      'PUT /pedidos/:id',
      'DELETE /pedidos/:id'
    ])

    const again = await store.getState().generateCrud(node.id)
    expect(again.ok && again.value.slug).toBe('pedidos-api-2')

    const api = generated.value
    const byKey = Object.fromEntries(
      api.endpoints.map((endpoint) => [`${endpoint.method} ${endpoint.path}`, endpoint])
    )

    const list = await store.getState().testEndpoint(byKey['GET /pedidos']!, {
      params: {},
      query: {},
      headers: {},
      body: undefined
    })
    expect(list.status).toBe(200)
    const listRecorded = await adapter.getEndpoint(byKey['GET /pedidos']!.id)
    expect(listRecorded?.lastRun).toMatchObject({ status: 200 })
    expect(Array.isArray(list.body) && list.body).toHaveLength(3)
    expect(list.trace.map((entry) => entry.stepId)).toEqual(['listar', 'responder'])

    const one = await store.getState().testEndpoint(byKey['GET /pedidos/:id']!, {
      params: { id: '2' },
      query: {},
      headers: {},
      body: undefined
    })
    expect(one.status).toBe(200)
    expect(one.body).toMatchObject({ id: 2, cliente: 'Luis Pérez' })

    const invalid = await store.getState().testEndpoint(byKey['GET /pedidos/:id']!, {
      params: { id: 'abc' },
      query: {},
      headers: {},
      body: undefined
    })
    expect(invalid.status).toBe(400)
    expect(invalid.body).toMatchObject({ error: { code: 'invalid_input' } })

    const missing = await store.getState().testEndpoint(byKey['GET /pedidos/:id']!, {
      params: { id: '999' },
      query: {},
      headers: {},
      body: undefined
    })
    expect(missing.status).toBe(404)

    const created = await store.getState().testEndpoint(byKey['POST /pedidos']!, {
      params: {},
      query: {},
      headers: {},
      body: {
        cliente: 'Eva',
        producto: 'Ratón',
        cantidad: 1,
        total: 25,
        estado: 'nuevo'
      }
    })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ cliente: 'Eva', total: 25 })

    const updated = await store.getState().testEndpoint(byKey['PUT /pedidos/:id']!, {
      params: { id: '1' },
      query: {},
      headers: {},
      body: {
        cliente: 'Ana López',
        producto: 'Auriculares inalámbricos',
        cantidad: 1,
        total: 59.9,
        estado: 'entregado'
      }
    })
    expect(updated.status).toBe(200)
    expect(updated.body).toMatchObject({ id: 1, estado: 'entregado' })

    const updateMissing = await store.getState().testEndpoint(byKey['PUT /pedidos/:id']!, {
      params: { id: '999' },
      query: {},
      headers: {},
      body: {
        cliente: 'Nadie',
        producto: 'X',
        cantidad: 1,
        total: 1,
        estado: 'nuevo'
      }
    })
    expect(updateMissing.status).toBe(404)

    const deleted = await store.getState().testEndpoint(byKey['DELETE /pedidos/:id']!, {
      params: { id: '3' },
      query: {},
      headers: {},
      body: undefined
    })
    expect(deleted.status).toBe(204)
    expect(deleted.body).toEqual({ deleted: true, id: 3 })

    // Las pruebas son sandbox: el nodo local conserva sus 3 registros.
    const unchanged = await adapter.getNode(node.id)
    expect(Array.isArray(unchanged?.data) && unchanged?.data).toHaveLength(3)
  })

  it('devuelve errores tipados y no deja APIs huérfanas si falla el CRUD', async () => {
    const { adapter } = makeAdapter()
    const store = createApisStore({ adapter })
    await store.getState().init()

    const missingNode = await store.getState().generateCrud('no-existe')
    expect(missingNode.ok).toBe(false)
    if (!missingNode.ok) expect(missingNode.code).toBe('node_not_found')

    const node = await seedPedidos(adapter)
    await store.getState().init()
    // El store ya estaba inicializado; forzamos recarga de nodos con refreshList.
    await store.getState().refreshList()
    expect(store.getState().nodes.some((item) => item.id === node.id)).toBe(true)

    const created = await store.getState().generateCrud(node.id)
    expect(created.ok).toBe(true)
    if (!created.ok) return

    const duplicate = await store.getState().createEndpoint(created.value.id, {
      name: 'Duplicado',
      method: 'GET',
      path: '/pedidos'
    })
    expect(duplicate.ok).toBe(false)
    if (!duplicate.ok) expect(duplicate.code).toBe('endpoint_exists')

    const loaded = await store.getState().loadApi('no-existe')
    expect(loaded).toBeUndefined()
    expect(store.getState().currentStatus).toBe('not_found')
  })
})
