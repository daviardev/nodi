import { describe, expect, it } from 'vitest'
import type { NodeDocument } from '@/domain/node/types'
import { StorageError, isStorageError } from './index'
import {
  CURRENT_LOCAL_VERSION,
  LOCAL_STORAGE_KEY,
  LocalStorageAdapter,
  createEmptyLocalState,
  migrateLocalState,
  parseLocalState,
  type StorageLike
} from './local'
import {
  LOCAL_STORAGE_LIMIT_BYTES,
  formatBytes,
  isQuotaExceededError,
  utf8ByteLength
} from './quota'

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>()
  throwOnSet: unknown = null

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw this.throwOnSet
    this.map.set(key, value)
  }

  removeItem(key: string): void {
    this.map.delete(key)
  }
}

const UUID_1 = '11111111-1111-4111-8111-111111111111'
const UUID_2 = '22222222-2222-4222-8222-222222222222'
const UUID_3 = '33333333-3333-4333-8333-333333333333'

function validNode(overrides: Partial<NodeDocument> = {}): NodeDocument {
  return {
    id: UUID_1,
    name: 'api_config',
    format: 'json',
    data: { host: 'api.dev', port: 8443 },
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
    ...overrides
  }
}

function makeAdapter(storage = new MemoryStorage(), extra: Partial<{ limitBytes: number }> = {}) {
  let tick = 0
  let idIndex = 0
  const ids = [UUID_1, UUID_2, UUID_3]
  const adapter = new LocalStorageAdapter({
    storage,
    newId: () => ids[idIndex++] ?? UUID_3,
    now: () => new Date(Date.UTC(2026, 11, 29, 10, 0, tick++)),
    ...extra
  })
  return { adapter, storage }
}

describe('cuota y bytes', () => {
  it('mide bytes UTF-8 reales', () => {
    expect(utf8ByteLength('hola')).toBe(4)
    expect(utf8ByteLength('ñ')).toBe(2)
    expect(utf8ByteLength('😀')).toBe(4)
    expect(utf8ByteLength('año')).toBe(4)
    expect(utf8ByteLength('')).toBe(0)
  })

  it('formatea bytes de forma legible', () => {
    expect(formatBytes(0)).toMatch(/^0 B$/)
    expect(formatBytes(512)).toMatch(/^512 B$/)
    expect(formatBytes(1536)).toMatch(/1,5 KB/)
    expect(formatBytes(5 * 1024 * 1024)).toMatch(/5 MB/)
    expect(formatBytes(-1)).toBe('0 B')
  })

  it('detecta errores de cuota del navegador', () => {
    expect(isQuotaExceededError({ name: 'QuotaExceededError' })).toBe(true)
    expect(isQuotaExceededError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true)
    expect(isQuotaExceededError({ code: 22 })).toBe(true)
    expect(isQuotaExceededError({ code: 1014 })).toBe(true)
    expect(isQuotaExceededError(new Error('otra cosa'))).toBe(false)
    expect(isQuotaExceededError(null)).toBe(false)
    expect(isQuotaExceededError('QuotaExceededError')).toBe(false)
  })

  it('el límite por defecto es 5 MB', () => {
    expect(LOCAL_STORAGE_LIMIT_BYTES).toBe(5 * 1024 * 1024)
  })
})

describe('migrateLocalState y parseLocalState', () => {
  it('acepta la versión 1 con colecciones por defecto', () => {
    const result = migrateLocalState({ version: 1, nodes: [validNode()] })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.migrated).toBe(false)
    expect(result.state.version).toBe(1)
    expect(result.state.nodes).toHaveLength(1)
    expect(result.state.requests).toEqual([])
    expect(result.state.environments).toEqual([])
    expect(result.state.apis).toEqual([])
    expect(result.state.settings).toEqual({})
  })

  it('migra estados legacy sin versión o versión 0 y conserva colecciones', () => {
    for (const legacy of [
      { nodes: [validNode()] },
      { version: 0, nodes: [validNode()], settings: { sidebar: 'collapsed' } }
    ]) {
      const result = migrateLocalState(legacy)
      expect(result.ok).toBe(true)
      if (!result.ok) continue
      expect(result.migrated).toBe(true)
      expect(result.state.version).toBe(CURRENT_LOCAL_VERSION)
      expect(result.state.nodes).toHaveLength(1)
      expect(result.state.requests).toEqual([])
    }
    const withSettings = migrateLocalState({
      version: 0,
      nodes: [],
      settings: { tema: 'claro' }
    })
    expect(withSettings.ok && withSettings.state.settings).toEqual({ tema: 'claro' })
  })

  it('rechaza versiones futuras y estados corruptos sin lanzar excepciones', () => {
    const future = migrateLocalState({ version: 2, nodes: [] })
    expect(future.ok).toBe(false)
    if (!future.ok) expect(future.code).toBe('unsupported_version')

    const invalidCases: unknown[] = [
      null,
      [],
      'texto',
      42,
      { version: 1, nodes: 'no' },
      { version: 1, nodes: [{ ...validNode(), data: JSON.parse('{"__proto__": 1}') }] },
      { version: 1, nodes: [{ ...validNode(), id: 'no-uuid' }] },
      { version: 0 },
      { version: '1', nodes: [] }
    ]
    for (const value of invalidCases) {
      const result = migrateLocalState(value)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.code).toBe('corrupt_state')
    }
  })

  it('parsea JSON válido y detecta texto no JSON', () => {
    const ok = parseLocalState(JSON.stringify(createEmptyLocalState()))
    expect(ok.ok).toBe(true)
    const bad = parseLocalState('{ roto')
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.code).toBe('corrupt_state')
  })
})

describe('LocalStorageAdapter', () => {
  it('arranca vacío con la clave nodi:v1 y medidor en cero nodos', async () => {
    const { adapter, storage } = makeAdapter()
    expect(adapter.kind).toBe('local')
    expect(adapter.key).toBe(LOCAL_STORAGE_KEY)
    expect(await adapter.listNodes()).toEqual([])
    expect(await adapter.getNode('nada')).toBeNull()
    const usage = await adapter.getUsage()
    expect(usage.limitBytes).toBe(LOCAL_STORAGE_LIMIT_BYTES)
    expect(usage.usedBytes).toBe(utf8ByteLength(JSON.stringify(createEmptyLocalState())))
    expect(storage.map.size).toBe(0)
  })

  it('crea nodos con id y timestamps, los persiste y sobrevive a recarga', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage)
    const node = await adapter.createNode({
      name: '  api_config  ',
      format: 'json',
      data: { host: 'api.dev', port: 8443 }
    })

    expect(node.id).toBe(UUID_1)
    expect(node.name).toBe('api_config')
    expect(node.format).toBe('json')
    expect(node.createdAt).toBe('2026-12-29T10:00:00.000Z')
    expect(node.updatedAt).toBe(node.createdAt)
    expect(node.data).toEqual({ host: 'api.dev', port: 8443 })

    const persisted = JSON.parse(storage.getItem('nodi:v1') ?? '{}')
    expect(persisted.version).toBe(1)
    expect(persisted.nodes).toHaveLength(1)
    expect(persisted.nodes[0].id).toBe(UUID_1)

    const reloaded = new LocalStorageAdapter({ storage })
    expect(await reloaded.listNodes()).toEqual([
      {
        id: UUID_1,
        name: 'api_config',
        format: 'json',
        createdAt: node.createdAt,
        updatedAt: node.updatedAt
      }
    ])
    expect(await reloaded.getNode(UUID_1)).toEqual(node)
  })

  it('usa datos en blanco según el formato cuando no se pasan', async () => {
    const { adapter } = makeAdapter()
    const json = await adapter.createNode({ name: 'json', format: 'json' })
    const csv = await adapter.createNode({ name: 'csv', format: 'csv' })
    expect(json.data).toEqual({})
    expect(csv.data).toEqual([])
  })

  it('lista resúmenes ordenados por updatedAt descendente', async () => {
    const { adapter } = makeAdapter()
    const first = await adapter.createNode({ name: 'Primero', format: 'json' })
    const second = await adapter.createNode({ name: 'Segundo', format: 'toml' })
    const third = await adapter.createNode({ name: 'Tercero', format: 'csv' })
    await adapter.updateNode(first.id, { name: 'Primero actualizado' })

    const list = await adapter.listNodes()
    expect(list.map((item) => item.id)).toEqual([first.id, third.id, second.id])
    expect(list[0]?.name).toBe('Primero actualizado')
    expect(list[0]).not.toHaveProperty('data')
  })

  it('devuelve copias: mutar el nodo recibido no altera el almacén', async () => {
    const { adapter } = makeAdapter()
    const created = await adapter.createNode({ name: 'Nodo', format: 'json', data: { a: [1] } })
    ;(created.data as Record<string, unknown[]>).a?.push(2)
    created.name = 'Cambiado'

    const fetched = await adapter.getNode(created.id)
    expect(fetched?.name).toBe('Nodo')
    expect(fetched?.data).toEqual({ a: [1] })
  })

  it('actualiza nombre, formato y datos; respeta baseUpdatedAt y detecta conflictos', async () => {
    const { adapter } = makeAdapter()
    const node = await adapter.createNode({ name: 'Original', format: 'json', data: { a: 1 } })

    const updated = await adapter.updateNode(
      node.id,
      { name: 'Renombrado', format: 'toml', data: { a: 2 } },
      { baseUpdatedAt: node.updatedAt }
    )
    expect(updated.name).toBe('Renombrado')
    expect(updated.format).toBe('toml')
    expect(updated.data).toEqual({ a: 2 })
    expect(updated.createdAt).toBe(node.createdAt)
    expect(updated.updatedAt).not.toBe(node.updatedAt)

    await expect(
      adapter.updateNode(node.id, { name: 'Tarde' }, { baseUpdatedAt: node.updatedAt })
    ).rejects.toMatchObject({ code: 'conflict' })
    expect((await adapter.getNode(node.id))?.name).toBe('Renombrado')
  })

  it('rechaza entradas inválidas y nodos inexistentes con errores tipados', async () => {
    const { adapter } = makeAdapter()
    await expect(adapter.createNode({ name: '   ', format: 'json' })).rejects.toSatisfy((error) =>
      isStorageError(error, 'invalid_input')
    )
    await expect(adapter.createNode({ name: 'x', format: 'yaml' as never })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(
      adapter.createNode({ name: 'x', format: 'json', data: { bad: Number.NaN } })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(adapter.updateNode('missing', { name: 'x' })).rejects.toMatchObject({
      code: 'node_not_found'
    })
    await expect(adapter.deleteNode('missing')).rejects.toMatchObject({ code: 'node_not_found' })

    const node = await adapter.createNode({ name: 'Válido', format: 'json' })
    await expect(adapter.updateNode(node.id, { name: '' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.updateNode(node.id, { format: 'yaml' as never })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.updateNode(node.id, { data: { '': 1 } })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    expect(isStorageError(new StorageError('conflict', 'x'), 'conflict')).toBe(true)
    expect(isStorageError(new Error('x'), 'conflict')).toBe(false)
  })

  it('elimina nodos y persiste el borrado', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage)
    const node = await adapter.createNode({ name: 'Efímero', format: 'json' })
    await adapter.deleteNode(node.id)
    expect(await adapter.listNodes()).toEqual([])

    const reloaded = new LocalStorageAdapter({ storage })
    expect(await reloaded.listNodes()).toEqual([])
  })

  it('bloquea la escritura al superar el límite en bytes sin mutar estado ni almacenamiento', async () => {
    const storage = new MemoryStorage()
    const { adapter: base } = makeAdapter(storage)
    const emptyBytes = (await base.getUsage()).usedBytes
    const { adapter } = makeAdapter(storage, { limitBytes: emptyBytes + 60 })

    await expect(
      adapter.createNode({ name: 'Grande', format: 'json', data: { texto: 'x'.repeat(200) } })
    ).rejects.toSatisfy((error) => isStorageError(error, 'quota_exceeded'))
    expect(await adapter.listNodes()).toEqual([])
    expect((await adapter.getUsage()).usedBytes).toBe(emptyBytes)
    expect(storage.map.size).toBe(0)
  })

  it('acepta una escritura que cabe justo y bloquea la siguiente', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage, { limitBytes: 1024 * 1024 })
    const first = await adapter.createNode({ name: 'Cabe', format: 'json', data: { a: 1 } })
    const usedAfterFirst = (await adapter.getUsage()).usedBytes

    const { adapter: tight } = makeAdapter(storage, { limitBytes: usedAfterFirst })
    expect((await tight.getUsage()).limitBytes).toBe(usedAfterFirst)
    await expect(tight.createNode({ name: 'No cabe', format: 'json' })).rejects.toMatchObject({
      code: 'quota_exceeded'
    })
    expect(await tight.listNodes()).toHaveLength(1)
    expect((await tight.getNode(first.id))?.name).toBe('Cabe')
  })

  it('mapea QuotaExceededError del navegador a quota_exceeded sin cambios parciales', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage)
    storage.throwOnSet = Object.assign(new Error('lleno'), { name: 'QuotaExceededError' })

    await expect(adapter.createNode({ name: 'Nodo', format: 'json' })).rejects.toMatchObject({
      code: 'quota_exceeded'
    })
    expect(await adapter.listNodes()).toEqual([])
    expect(storage.map.size).toBe(0)
  })

  it('mapea otros errores de escritura a storage_unavailable', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage)
    storage.throwOnSet = new Error('bloqueado')

    await expect(adapter.createNode({ name: 'Nodo', format: 'json' })).rejects.toMatchObject({
      code: 'storage_unavailable'
    })
    expect(await adapter.listNodes()).toEqual([])
  })

  it('recupera JSON corrupto con estado vacío y conserva el backup descargable', async () => {
    const storage = new MemoryStorage()
    storage.setItem('nodi:v1', '{ esto no es json')
    const { adapter } = makeAdapter(storage)

    expect(await adapter.listNodes()).toEqual([])
    const backup = adapter.getCorruptBackup()
    expect(backup?.raw).toBe('{ esto no es json')
    expect(backup?.message.length).toBeGreaterThan(0)
    expect(storage.getItem('nodi:v1')).toBe('{ esto no es json')

    await adapter.createNode({ name: 'Nuevo', format: 'json' })
    expect(adapter.getCorruptBackup()?.raw).toBe('{ esto no es json')
    adapter.dismissCorruptBackup()
    expect(adapter.getCorruptBackup()).toBeNull()
  })

  it('trata una versión futura como backup recuperable con motivo claro', async () => {
    const storage = new MemoryStorage()
    storage.setItem('nodi:v1', JSON.stringify({ version: 99, nodes: [] }))
    const { adapter } = makeAdapter(storage)
    expect(await adapter.listNodes()).toEqual([])
    const backup = adapter.getCorruptBackup()
    expect(backup?.raw).toContain('"version":99')
    expect(backup?.message).toContain('99')
  })

  it('exporta un backup JSON válido y reimportable', async () => {
    const { adapter } = makeAdapter()
    await adapter.createNode({ name: 'Respaldo', format: 'json', data: { ok: true } })
    const backup = adapter.exportBackup()
    const parsed = parseLocalState(backup)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.state.nodes[0]?.name).toBe('Respaldo')
  })

  it('acepta construirse sin almacenamiento y falla con storage_unavailable al usarlo', async () => {
    expect(() => new LocalStorageAdapter()).not.toThrow()
    if (globalThis.localStorage === undefined) {
      const adapter = new LocalStorageAdapter()
      await expect(adapter.listNodes()).rejects.toMatchObject({ code: 'storage_unavailable' })
      await expect(adapter.listNodes()).rejects.toBeInstanceOf(StorageError)
    }
  })
})
