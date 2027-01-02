import { describe, expect, it } from 'vitest'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import { createPlaygroundStore } from './playground'
import { createApisStore } from './apis'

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

function makeAdapter() {
  let counter = 0
  return new LocalStorageAdapter({
    storage: new MemoryStorage(),
    newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    now: () => new Date(Date.UTC(2027, 0, 1, 10, 0, counter))
  })
}

describe('runner de pruebas local', () => {
  it('ejecuta una carpeta del Playground encadenando variables y aserciones', async () => {
    const adapter = makeAdapter()
    await adapter.createRequest({
      name: 'Login',
      method: 'GET',
      url: 'https://api.test/login',
      folder: 'Auth',
      tests: [
        { id: 's1', kind: 'status', value: '200', enabled: true },
        { id: 'j1', kind: 'jsonPath', target: 'token', value: 'abc', enabled: true }
      ],
      extracts: [{ id: 'e1', name: 'token', path: 'token', enabled: true }]
    })
    await adapter.createRequest({
      name: 'Perfil',
      method: 'GET',
      url: 'https://api.test/me',
      folder: 'Auth',
      headers: [{ key: 'Authorization', value: 'Bearer {{token}}', enabled: true }],
      tests: [{ id: 'c1', kind: 'contains', value: 'Ana', enabled: true }]
    })
    await adapter.createRequest({
      name: 'Otra carpeta',
      method: 'GET',
      url: 'https://api.test/other',
      folder: 'Otros',
      tests: [{ id: 's2', kind: 'status', value: '500', enabled: true }]
    })

    const seen: Array<{ url: string; auth: string | null }> = []
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const headers = new Headers(init?.headers)
      seen.push({ url, auth: headers.get('authorization') })
      if (url.endsWith('/login')) {
        return new Response(JSON.stringify({ token: 'abc' }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      }
      return new Response(JSON.stringify({ user: 'Ana' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    }

    const store = createPlaygroundStore({ adapter, fetchImpl })
    await store.getState().init()
    const report = await store.getState().runCollection({ folder: 'Auth', scope: 'Auth' })
    expect(report).not.toBeNull()
    expect(report?.total).toBe(2)
    expect(report?.passed).toBe(2)
    expect(report?.failed).toBe(0)
    expect(seen[0]?.url).toBe('https://api.test/login')
    expect(seen[1]?.url).toBe('https://api.test/me')
    expect(seen[1]?.auth).toBe('Bearer abc')
    expect(report?.items[0]?.extracts).toEqual({ token: 'abc' })
    expect(store.getState().sessionVariables).toEqual([
      expect.objectContaining({ key: 'token', value: 'abc' })
    ])
    expect(store.getState().runnerReport?.passed).toBe(2)
  })

  it('marca fallos de aserción y ejecuta todos los endpoints de una API local', async () => {
    const adapter = makeAdapter()
    const api = await adapter.createApi({ name: 'Tienda', slug: 'tienda' })
    const ok = await adapter.createEndpoint(api.id, {
      name: 'Listar',
      method: 'GET',
      path: '/items',
      tests: [{ id: 's1', kind: 'status', value: '200', enabled: true }]
    })
    await adapter.createEndpoint(api.id, {
      name: 'Crear',
      method: 'POST',
      path: '/items',
      tests: [{ id: 's2', kind: 'status', value: '201', enabled: true }]
    })
    const store = createApisStore({ adapter })
    const report = await store.getState().runApiEndpoints(api.id)
    expect(report?.total).toBe(2)
    expect(report?.passed).toBe(1)
    expect(report?.failed).toBe(1)
    expect(report?.items[0]).toMatchObject({ requestId: ok.id, ok: true, status: 200 })
    expect(report?.items[1]?.assertions[0]?.passed).toBe(false)
    expect(report?.scope).toContain('/api/d/tienda')
    store.getState().clearRunnerReport()
    expect(store.getState().runnerReport).toBeNull()
  })
})
