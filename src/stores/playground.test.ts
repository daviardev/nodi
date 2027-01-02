import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import { createPlaygroundStore, HISTORY_LIMIT } from './playground'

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
  '55555555-5555-4555-8555-555555555555'
]

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers }
  })
}

function makeSetup(options: { fetchImpl?: typeof fetch; limitBytes?: number } = {}) {
  let tick = 0
  let idIndex = 0
  const storage = new MemoryStorage()
  const adapter = new LocalStorageAdapter({
    storage,
    limitBytes: options.limitBytes,
    newId: () => IDS[idIndex++] ?? IDS[4]!,
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))
  })
  const onStorageError = vi.fn()
  const store = createPlaygroundStore({
    adapter,
    fetchImpl: options.fetchImpl,
    onStorageError
  })
  return { store, adapter, storage, onStorageError }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('playground store: peticiones guardadas', () => {
  it('inicializa listas vacías y un borrador de petición', async () => {
    const { store } = makeSetup()
    await store.getState().init()
    expect(store.getState().status).toBe('ready')
    expect(store.getState().savedRequests).toEqual([])
    expect(store.getState().environments).toEqual([])
    expect(store.getState().current.id).toBe('')
  })

  it('crea, actualiza, duplica y elimina peticiones guardadas', async () => {
    const { store } = makeSetup()
    await store.getState().init()

    store.getState().updateCurrent({
      name: 'Listar pedidos',
      url: 'https://api.dev/pedidos',
      method: 'POST',
      body: { type: 'json', content: '{"a":1}' }
    })
    expect(store.getState().dirty).toBe(true)
    const saved = await store.getState().saveCurrent()
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.value.id).toBe(IDS[0])
    expect(store.getState().dirty).toBe(false)
    expect(store.getState().savedRequests).toHaveLength(1)

    store.getState().updateCurrent({ url: 'https://api.dev/v2/pedidos' })
    const updated = await store.getState().saveCurrent()
    expect(updated.ok && updated.value.id).toBe(IDS[0])
    expect(updated.ok && updated.value.url).toBe('https://api.dev/v2/pedidos')
    expect(store.getState().savedRequests).toHaveLength(1)

    const duplicated = await store.getState().duplicateCurrent()
    expect(duplicated.ok).toBe(true)
    if (duplicated.ok) {
      expect(duplicated.value.name).toBe('Listar pedidos (copia)')
      expect(duplicated.value.id).toBe(IDS[1])
    }
    expect(store.getState().savedRequests).toHaveLength(2)

    const secondId = store.getState().current.id
    const deleted = await store.getState().deleteSaved(secondId)
    expect(deleted.ok).toBe(true)
    expect(store.getState().savedRequests).toHaveLength(1)
    expect(store.getState().current.id).toBe('')

    store.getState().newRequest()
    expect(store.getState().dirty).toBe(false)
    expect(store.getState().current.id).toBe('')
  })

  it('selecciona una petición guardada y valida el nombre al guardar', async () => {
    const { store } = makeSetup()
    await store.getState().init()
    store.getState().updateCurrent({ name: 'Primera', url: 'https://api.dev/1' })
    const saved = await store.getState().saveCurrent()
    if (!saved.ok) return
    store.getState().newRequest()
    await store.getState().selectRequest(saved.value.id)
    expect(store.getState().current.name).toBe('Primera')
    expect(store.getState().dirty).toBe(false)

    await store.getState().selectRequest('no-existe')
    expect(store.getState().current.name).toBe('Primera')

    store.getState().updateCurrent({ name: '   ' })
    const invalid = await store.getState().saveCurrent()
    expect(invalid).toEqual({ ok: false, code: 'invalid_input' })
  })

  it('propaga cuota al guardar y llama al aviso de error de almacenamiento', async () => {
    const storage = new MemoryStorage()
    const probe = new LocalStorageAdapter({ storage })
    const emptyBytes = (await probe.getUsage()).usedBytes
    const { store, onStorageError } = makeSetup({
      limitBytes: emptyBytes + 80
    })
    await store.getState().init()
    store.getState().updateCurrent({
      name: 'Grande',
      url: 'https://api.dev',
      body: { type: 'text', content: 'x'.repeat(400) }
    })
    const result = await store.getState().saveCurrent()
    expect(result).toEqual({ ok: false, code: 'quota_exceeded' })
    expect(onStorageError).toHaveBeenCalledWith('quota_exceeded')
    expect(store.getState().savedRequests).toEqual([])
  })
})

describe('playground store: entornos y variables de sesión', () => {
  it('crea, actualiza, selecciona y elimina entornos', async () => {
    const { store } = makeSetup()
    await store.getState().init()

    const created = await store.getState().createEnvironment('  Local ')
    expect(created.ok).toBe(true)
    if (!created.ok) return
    expect(created.value.name).toBe('Local')
    expect(store.getState().activeEnvironmentId).toBe(created.value.id)

    const updated = await store.getState().updateEnvironment(created.value.id, {
      variables: [{ key: 'baseUrl', value: 'https://api.dev', enabled: true }]
    })
    expect(updated.ok && updated.value.variables).toEqual([
      { key: 'baseUrl', value: 'https://api.dev', enabled: true }
    ])

    const invalid = await store.getState().createEnvironment('  ')
    expect(invalid).toEqual({ ok: false, code: 'invalid_input' })

    const second = await store.getState().createEnvironment('Prod')
    expect(second.ok).toBe(true)
    expect(store.getState().activeEnvironmentId).not.toBe(created.value.id)

    store.getState().setActiveEnvironment(created.value.id)
    expect(store.getState().activeEnvironmentId).toBe(created.value.id)
    store.getState().setActiveEnvironment('no-existe')
    expect(store.getState().activeEnvironmentId).toBeNull()

    await store.getState().deleteEnvironment(created.value.id)
    expect(store.getState().environments.map((env) => env.name)).toEqual(['Prod'])

    store.getState().setSessionVariables([
      { key: 'token', value: 'abc', enabled: true },
      { key: 'apagada', value: 'x', enabled: false }
    ])
    expect(store.getState().sessionVariables).toHaveLength(2)
  })
})

describe('playground store: ejecución, historial y cancelación', () => {
  it('envía interpolando entorno y variables de sesión, guarda respuesta e historial', async () => {
    const fakeFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe('https://api.dev/pedidos?estado=nuevo')
      expect(init?.method).toBe('GET')
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer secreto')
      return jsonResponse({ items: [1, 2] }, 200, { 'x-demo': 'ok' })
    })
    const { store } = makeSetup({ fetchImpl: fakeFetch as unknown as typeof fetch })
    await store.getState().init()
    const env = await store.getState().createEnvironment('Local')
    if (!env.ok) return
    await store.getState().updateEnvironment(env.value.id, {
      variables: [{ key: 'baseUrl', value: 'https://api.dev', enabled: true }]
    })
    store.getState().setSessionVariables([{ key: 'token', value: 'secreto', enabled: true }])
    store.getState().updateCurrent({
      name: 'Pedidos',
      url: '{{baseUrl}}/pedidos',
      params: [{ key: 'estado', value: 'nuevo', enabled: true }],
      auth: { type: 'bearer', token: '{{token}}' }
    })

    await store.getState().send()
    const state = store.getState()
    expect(state.sending).toBe(false)
    expect(state.response?.status).toBe(200)
    expect(state.response?.bodyText).toBe('{"items":[1,2]}')
    expect(state.response?.headersRecord['x-demo']).toBe('ok')
    expect(state.history).toHaveLength(1)
    expect(state.history[0]).toMatchObject({
      name: 'Pedidos',
      method: 'GET',
      status: 200,
      ok: true
    })
    expect(fakeFetch).toHaveBeenCalledTimes(1)
  })

  it('marca variables faltantes y errores de URL sin lanzar fetch', async () => {
    const fakeFetch = vi.fn(async () => jsonResponse({ ok: true }))
    const { store } = makeSetup({ fetchImpl: fakeFetch as unknown as typeof fetch })
    await store.getState().init()
    store.getState().updateCurrent({ url: 'https://api.dev/{{path}}' })
    await store.getState().send()
    expect(fakeFetch).toHaveBeenCalledTimes(1)
    expect(store.getState().lastMissing).toEqual(['path'])

    store.getState().updateCurrent({ url: 'no-es-url' })
    await store.getState().send()
    expect(fakeFetch).toHaveBeenCalledTimes(1)
    expect(store.getState().responseError?.kind).toBe('invalid_request')
    expect(store.getState().responseError?.code).toBe('invalid_url')
  })

  it('registra errores de red y permite limpiar el historial', async () => {
    const fakeFetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    const { store } = makeSetup({ fetchImpl: fakeFetch as unknown as typeof fetch })
    await store.getState().init()
    store.getState().updateCurrent({ name: 'Falla', url: 'https://api.dev/falla' })
    await store.getState().send()
    expect(store.getState().responseError).toMatchObject({ kind: 'network' })
    expect(store.getState().response).toBeNull()
    expect(store.getState().history[0]).toMatchObject({ status: null, ok: false })
    store.getState().clearHistory()
    expect(store.getState().history).toEqual([])
  })

  it('cancela una petición en curso y la registra como cancelada', async () => {
    const fakeFetch = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          })
        })
    )
    const { store } = makeSetup({ fetchImpl: fakeFetch as unknown as typeof fetch })
    await store.getState().init()
    store.getState().updateCurrent({ url: 'https://api.dev/lento' })
    const pending = store.getState().send()
    expect(store.getState().sending).toBe(true)
    store.getState().cancel()
    await pending
    expect(store.getState().sending).toBe(false)
    expect(store.getState().responseError).toMatchObject({ kind: 'aborted' })
    expect(store.getState().history[0]?.error).toBe('Cancelada')
  })

  it('limita el historial a 20 entradas con la más reciente primero', async () => {
    let counter = 0
    const fakeFetch = vi.fn(async () => jsonResponse({ n: ++counter }))
    const { store } = makeSetup({ fetchImpl: fakeFetch as unknown as typeof fetch })
    await store.getState().init()
    store.getState().updateCurrent({ name: 'Bucle', url: 'https://api.dev/n' })
    for (let index = 0; index < HISTORY_LIMIT + 3; index += 1) {
      await store.getState().send()
    }
    expect(store.getState().history).toHaveLength(HISTORY_LIMIT)
    expect(store.getState().history[0]?.status).toBe(200)
    expect(fakeFetch).toHaveBeenCalledTimes(HISTORY_LIMIT + 3)
  })
})

describe('playground store: mocks y colecciones', () => {
  it('guarda una respuesta como mock y responde con ella sin importar la red', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ hola: 'mundo' }))
    const { store } = makeSetup({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await store.getState().init()
    store.getState().setMockEnabled(true)
    expect(store.getState().mockEnabled).toBe(false)
    store.getState().updateCurrent({ name: 'Mock', url: 'https://api.ejemplo.dev/datos' })
    expect(store.getState().saveMockFromResponse()).toBe(false)
    await store.getState().send()
    expect(store.getState().response?.status).toBe(200)
    expect(store.getState().saveMockFromResponse()).toBe(true)
    expect(store.getState().current.mock?.body).toContain('mundo')
    store.getState().setMockEnabled(true)
    expect(store.getState().mockEnabled).toBe(true)
    const calls = fetchImpl.mock.calls.length
    await store.getState().send()
    expect(store.getState().response?.mock).toBe(true)
    expect(store.getState().response?.bodyText).toContain('mundo')
    expect(fetchImpl.mock.calls.length).toBe(calls)
    store.getState().clearMock()
    expect(store.getState().current.mock).toBeNull()
    expect(store.getState().mockEnabled).toBe(false)
  })

  it('importa peticiones de una colección y las persiste con su carpeta', async () => {
    const { store, adapter } = makeSetup()
    await store.getState().init()
    const result = await store.getState().importRequests([
      {
        name: 'Uno',
        method: 'GET',
        url: 'https://api.ejemplo.dev/uno',
        folder: 'Remota'
      },
      { name: 'Dos', method: 'POST', url: 'https://api.ejemplo.dev/dos', folder: null }
    ])
    expect(result).toEqual({ ok: true, value: 2 })
    expect(store.getState().savedRequests).toHaveLength(2)
    expect(store.getState().savedRequests.map((item) => item.folder)).toEqual(
      expect.arrayContaining(['Remota', null])
    )
    expect(await adapter.listRequests()).toHaveLength(2)
  })
})

describe('playground store: variables de sesión y entornos importados', () => {
  it('guarda o actualiza una variable de sesión suelta', async () => {
    const { store } = makeSetup()
    await store.getState().init()
    store.getState().setSessionVariable('token', 'abc')
    store.getState().setSessionVariable('otro', '1')
    store.getState().setSessionVariable('token', 'def')
    expect(store.getState().sessionVariables).toEqual([
      { key: 'token', value: 'def', enabled: true },
      { key: 'otro', value: '1', enabled: true }
    ])
    store.getState().setSessionVariable('   ', 'x')
    expect(store.getState().sessionVariables).toHaveLength(2)
  })

  it('importa un entorno: persiste lo no secreto y pasa los secretos a sesión', async () => {
    const { store, adapter } = makeSetup()
    await store.getState().init()
    const result = await store.getState().importEnvironment({
      name: 'Local',
      variables: [
        { key: 'baseUrl', value: 'https://api.ejemplo.dev', enabled: true },
        { key: 'token', value: 'secreto', enabled: true, secret: true }
      ]
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.name).toBe('Local')
    expect(result.value.variables).toEqual([
      { key: 'baseUrl', value: 'https://api.ejemplo.dev', enabled: true }
    ])
    expect(store.getState().sessionVariables).toEqual([
      { key: 'token', value: 'secreto', enabled: true }
    ])
    expect(store.getState().activeEnvironmentId).toBe(result.value.id)
    expect(await adapter.listEnvironments()).toHaveLength(1)
  })
})

describe('playground store: historial persistente y favoritos', () => {
  it('persiste el historial, permite favoritos y repetir la petición', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }))
    const { store, adapter, storage } = makeSetup({
      fetchImpl: fetchImpl as unknown as typeof fetch
    })
    await store.getState().init()
    store.getState().updateCurrent({
      name: 'Listar',
      method: 'POST',
      url: 'https://api.ejemplo.dev/lista',
      params: [{ key: 'q', value: '1', enabled: true }],
      body: { type: 'json', content: '{"a":1}' }
    })
    await store.getState().saveCurrent()
    await store.getState().send()
    expect(store.getState().history).toHaveLength(1)
    const entry = store.getState().history[0]
    expect(entry?.request?.url).toBe('https://api.ejemplo.dev/lista')
    expect(await adapter.listRequestHistory()).toHaveLength(1)

    store.getState().toggleHistoryFavorite(entry!.id)
    expect(store.getState().history[0]?.favorite).toBe(true)

    // Nueva instancia/recarga: historial y favorito persisten
    const reloaded = createPlaygroundStore({ adapter })
    await reloaded.getState().init()
    expect(reloaded.getState().history).toHaveLength(1)
    expect(reloaded.getState().history[0]?.favorite).toBe(true)

    reloaded.getState().newRequest()
    reloaded.getState().replayHistory(entry!.id)
    const current = reloaded.getState().current
    expect(current.name).toBe('Listar')
    expect(current.method).toBe('POST')
    expect(current.url).toBe('https://api.ejemplo.dev/lista')
    expect(current.body.content).toBe('{"a":1}')
    expect(current.id).toBe('')
    expect(reloaded.getState().dirty).toBe(true)

    reloaded.getState().clearHistory()
    expect(reloaded.getState().history).toEqual([])
    const fresh = createPlaygroundStore({ adapter: new LocalStorageAdapter({ storage }) })
    await fresh.getState().init()
    expect(fresh.getState().history).toEqual([])
  })

  it('el historial guarda un snapshot de la petición al fallar la red', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('offline')
    })
    const { store, adapter } = makeSetup({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await store.getState().init()
    store.getState().updateCurrent({ name: 'Fallo', url: 'https://api.ejemplo.dev/x' })
    await store.getState().send()
    expect(store.getState().history[0]?.ok).toBe(false)
    expect((await adapter.listRequestHistory())[0]?.request?.url).toBe('https://api.ejemplo.dev/x')
  })
})
