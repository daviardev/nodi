import { describe, expect, it } from 'vitest'
import { migrateLocalState, type StorageLike } from './local'
import { LOCAL_STORAGE_KEY } from './index'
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
  '66666666-6666-4666-8666-666666666666'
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

describe('LocalStorageAdapter: peticiones guardadas', () => {
  it('crea, lista, obtiene, actualiza y elimina peticiones con valores por defecto', async () => {
    const { adapter, storage } = makeAdapter()
    const created = await adapter.createRequest({
      name: '  Listar pedidos  ',
      url: 'https://api.dev/pedidos'
    })

    expect(created).toMatchObject({
      id: IDS[0],
      name: 'Listar pedidos',
      method: 'GET',
      url: 'https://api.dev/pedidos',
      params: [],
      headers: [],
      body: { type: 'none', content: '' },
      auth: { type: 'none' },
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z'
    })

    const second = await adapter.createRequest({
      name: 'Crear pedido',
      method: 'POST',
      url: 'https://api.dev/pedidos',
      headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
      body: { type: 'json', content: '{"a":1}' },
      auth: { type: 'bearer', token: 'abc' }
    })
    expect(second.method).toBe('POST')
    expect(second.createdAt).toBe('2026-12-29T12:00:01.000Z')

    const list = await adapter.listRequests()
    expect(list.map((item) => item.name)).toEqual(['Crear pedido', 'Listar pedidos'])

    const fetched = await adapter.getRequest(created.id)
    expect(fetched?.name).toBe('Listar pedidos')
    expect(await adapter.getRequest('no-existe')).toBeNull()

    const updated = await adapter.updateRequest(created.id, {
      method: 'PATCH',
      params: [{ key: 'page', value: '2', enabled: true }],
      auth: { type: 'apiKey', key: 'x-api-key', value: 'k', in: 'header' }
    })
    expect(updated.method).toBe('PATCH')
    expect(updated.params).toEqual([{ key: 'page', value: '2', enabled: true }])
    expect(updated.name).toBe('Listar pedidos')
    expect(updated.updatedAt).not.toBe(created.updatedAt)

    const persisted = JSON.parse(storage.getItem(LOCAL_STORAGE_KEY) ?? '{}')
    expect(persisted.requests).toHaveLength(2)

    const reloaded = new LocalStorageAdapter({ storage })
    expect((await reloaded.listRequests()).map((item) => item.id)).toEqual([created.id, second.id])

    await adapter.deleteRequest(created.id)
    expect((await adapter.listRequests()).map((item) => item.id)).toEqual([second.id])
    await expect(adapter.deleteRequest('no-existe')).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })

  it('devuelve copias y rechaza entradas inválidas', async () => {
    const { adapter } = makeAdapter()
    const created = await adapter.createRequest({ name: 'Original' })
    created.headers.push({ key: 'X', value: '1', enabled: true })
    expect((await adapter.getRequest(created.id))?.headers).toEqual([])

    await expect(adapter.createRequest({ name: '   ' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(
      adapter.createRequest({ name: 'X', method: 'TRACE' as never })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(adapter.updateRequest('no-existe', { name: 'X' })).rejects.toMatchObject({
      code: 'node_not_found'
    })
    await expect(adapter.updateRequest(created.id, { name: '  ' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
  })

  it('respeta la cuota al guardar peticiones sin mutar el estado', async () => {
    const storage = new MemoryStorage()
    const { adapter: probe } = makeAdapter(storage)
    const emptyBytes = (await probe.getUsage()).usedBytes
    const { adapter } = makeAdapter(storage, emptyBytes + 80)
    await expect(
      adapter.createRequest({ name: 'Grande', body: { type: 'text', content: 'x'.repeat(300) } })
    ).rejects.toMatchObject({ code: 'quota_exceeded' })
    expect(await adapter.listRequests()).toEqual([])
  })
})

describe('LocalStorageAdapter: entornos', () => {
  it('crea, actualiza, lista y elimina entornos', async () => {
    const { adapter, storage } = makeAdapter()
    const env = await adapter.createEnvironment({
      name: '  Local  ',
      variables: [
        { key: 'baseUrl', value: 'http://localhost:4321', enabled: true },
        { key: 'token', value: 'secreto', enabled: true, secret: true }
      ]
    })
    expect(env.name).toBe('Local')
    expect(env.variables).toEqual([
      { key: 'baseUrl', value: 'http://localhost:4321', enabled: true }
    ])
    expect(storage.getItem(LOCAL_STORAGE_KEY)).not.toContain('secreto')

    const updated = await adapter.updateEnvironment(env.id, {
      name: 'Producción',
      variables: [{ key: 'baseUrl', value: 'https://api.dev', enabled: true }]
    })
    expect(updated.name).toBe('Producción')
    expect(updated.variables).toEqual([{ key: 'baseUrl', value: 'https://api.dev', enabled: true }])
    expect(updated.updatedAt).not.toBe(env.updatedAt)

    const second = await adapter.createEnvironment({ name: 'Staging' })
    expect((await adapter.listEnvironments()).map((item) => item.name)).toEqual([
      'Staging',
      'Producción'
    ])

    await adapter.deleteEnvironment(env.id)
    expect((await adapter.listEnvironments()).map((item) => item.id)).toEqual([second.id])
    await expect(adapter.deleteEnvironment('no-existe')).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })

  it('valida nombres y variables de entorno', async () => {
    const { adapter } = makeAdapter()
    await expect(adapter.createEnvironment({ name: ' ' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(
      adapter.createEnvironment({
        name: 'Roto',
        variables: [{ key: '', value: 'x', enabled: true }]
      })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    const env = await adapter.createEnvironment({ name: 'Válido' })
    await expect(adapter.updateEnvironment(env.id, { name: '' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.updateEnvironment('no-existe', { name: 'X' })).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })
})

describe('migración con colecciones de peticiones', () => {
  it('acepta el estado vacío con requests/environments y rechaza entradas corruptas', () => {
    const ok = migrateLocalState({
      version: 1,
      nodes: [],
      requests: [
        {
          id: 'r1',
          name: 'Test',
          method: 'GET',
          url: '',
          params: [],
          headers: [],
          body: { type: 'none', content: '' },
          auth: { type: 'none' }
        }
      ],
      environments: [{ id: 'e1', name: 'Local', variables: [] }],
      apis: [],
      settings: {}
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      expect(ok.state.requests).toHaveLength(1)
      expect(ok.state.environments).toHaveLength(1)
    }

    const corrupt = migrateLocalState({ version: 1, nodes: [], requests: [{ id: 'x' }] })
    expect(corrupt.ok).toBe(false)
    if (!corrupt.ok) expect(corrupt.code).toBe('corrupt_state')
  })
})
