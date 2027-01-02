import { describe, expect, it } from 'vitest'
import type { StorageLike } from './local'
import { LOCAL_STORAGE_KEY, StorageError } from './index'
import { LocalStorageAdapter } from './local'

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

const IDS = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  '66666666-6666-4666-8666-666666666666',
  '77777777-7777-4777-8777-777777777777'
]

function makeAdapter(storage = new MemoryStorage(), limitBytes?: number) {
  let tick = 0
  let idIndex = 0
  const adapter = new LocalStorageAdapter({
    storage,
    limitBytes,
    newId: () => IDS[idIndex++] ?? IDS[IDS.length - 1]!,
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))
  })
  return { adapter, storage }
}

function responseStep() {
  return {
    id: 'resp',
    name: 'Responder',
    type: 'response' as const,
    config: { status: 200, body: null, format: 'json' }
  }
}

describe('LocalStorageAdapter: APIs y endpoints', () => {
  it('crea, lista, actualiza y elimina APIs con slug único', async () => {
    const { adapter, storage } = makeAdapter()
    const api = await adapter.createApi({
      name: '  Pedidos API  ',
      slug: 'pedidos-api',
      description: 'Gestión de pedidos'
    })
    expect(api).toMatchObject({
      id: IDS[0],
      name: 'Pedidos API',
      slug: 'pedidos-api',
      description: 'Gestión de pedidos',
      corsOrigins: ['*'],
      rateLimitPerMin: 60,
      endpoints: []
    })

    await expect(adapter.createApi({ name: 'Otra', slug: 'pedidos-api' })).rejects.toMatchObject({
      code: 'slug_taken'
    })

    const updated = await adapter.updateApi(api.id, { name: 'Pedidos', rateLimitPerMin: 30 })
    expect(updated).toMatchObject({ name: 'Pedidos', rateLimitPerMin: 30, slug: 'pedidos-api' })
    expect(updated.updatedAt > api.updatedAt).toBe(true)

    const second = await adapter.createApi({ name: 'Usuarios', slug: 'usuarios-api' })
    await expect(adapter.updateApi(second.id, { slug: 'pedidos-api' })).rejects.toMatchObject({
      code: 'slug_taken'
    })
    await expect(adapter.createApi({ name: 'Mala', slug: 'X' })).rejects.toMatchObject({
      code: 'invalid_input'
    })

    const list = await adapter.listApis()
    expect(list.map((item) => item.slug)).toEqual(['usuarios-api', 'pedidos-api'])
    expect(list.every((item) => !('endpoints' in item))).toBe(true)

    await adapter.deleteApi(second.id)
    expect(await adapter.listApis()).toHaveLength(1)
    await expect(adapter.deleteApi('no-existe')).rejects.toMatchObject({ code: 'node_not_found' })

    // Persistencia y migración con APIs guardadas.
    const reloaded = new LocalStorageAdapter({ storage })
    expect((await reloaded.listApis()).map((item) => item.slug)).toEqual(['pedidos-api'])
    expect(storage.getItem(LOCAL_STORAGE_KEY)).toContain('pedidos-api')
  })

  it('gestiona endpoints con defaults, ruta normalizada y unicidad método+ruta', async () => {
    const { adapter, storage } = makeAdapter()
    const api = await adapter.createApi({ name: 'Pedidos', slug: 'pedidos-api' })

    const created = await adapter.createEndpoint(api.id, {
      name: 'Listar pedidos',
      method: 'GET',
      path: '/pedidos/'
    })
    expect(created).toMatchObject({
      id: IDS[1],
      apiId: api.id,
      name: 'Listar pedidos',
      method: 'GET',
      path: '/pedidos',
      input: { fields: [] },
      published: false,
      response: { status: 200, headers: {}, body: null, format: 'json' }
    })
    expect(created.steps).toHaveLength(1)
    expect(created.steps[0]?.type).toBe('response')

    await expect(
      adapter.createEndpoint(api.id, { name: 'Duplicado', method: 'GET', path: '/pedidos' })
    ).rejects.toMatchObject({ code: 'endpoint_exists' })

    await expect(
      adapter.createEndpoint(api.id, {
        name: 'Flujo vacío',
        method: 'POST',
        path: '/pedidos',
        steps: [
          {
            id: 'leer',
            name: 'Leer',
            type: 'data.read',
            config: { nodeId: 'n1' }
          }
        ]
      })
    ).rejects.toMatchObject({ code: 'invalid_input' })

    const detail = await adapter.createEndpoint(api.id, {
      name: 'Obtener pedido',
      method: 'GET',
      path: '/pedidos/:id',
      input: {
        fields: [{ name: 'id', in: 'path', type: 'string', required: true }]
      },
      steps: [responseStep()]
    })
    expect((await adapter.listEndpoints(api.id)).map((item) => item.path)).toEqual([
      '/pedidos',
      '/pedidos/:id'
    ])
    expect(await adapter.getEndpoint(detail.id)).toMatchObject({ name: 'Obtener pedido' })
    expect(await adapter.getEndpoint('no-existe')).toBeNull()

    const updated = await adapter.updateEndpoint(detail.id, {
      name: 'Ver pedido',
      method: 'PUT',
      path: '/pedidos/:id/'
    })
    expect(updated).toMatchObject({ name: 'Ver pedido', method: 'PUT', path: '/pedidos/:id' })

    await expect(adapter.updateEndpoint(detail.id, { path: '/pedidos' })).resolves.toMatchObject({
      path: '/pedidos'
    })

    const stored = await adapter.getApi(api.id)
    expect(stored?.endpoints).toHaveLength(2)

    await adapter.deleteEndpoint(detail.id)
    expect(await adapter.getEndpoint(detail.id)).toBeNull()
    expect(await adapter.listEndpoints(api.id)).toHaveLength(1)
    await expect(adapter.deleteEndpoint(detail.id)).rejects.toMatchObject({
      code: 'node_not_found'
    })
    await expect(
      adapter.createEndpoint('no-existe', {
        name: 'X',
        method: 'GET',
        path: '/x'
      })
    ).rejects.toBeInstanceOf(StorageError)

    const reloaded = new LocalStorageAdapter({ storage })
    expect((await reloaded.listEndpoints(api.id)).map((item) => item.name)).toEqual([
      'Listar pedidos'
    ])
  })

  it('aplica la cuota al guardar APIs', async () => {
    const { adapter } = makeAdapter(new MemoryStorage(), 100)
    await expect(adapter.createApi({ name: 'Pedidos', slug: 'pedidos-api' })).rejects.toMatchObject(
      { code: 'quota_exceeded' }
    )
    expect(await adapter.listApis()).toEqual([])
  })
})
