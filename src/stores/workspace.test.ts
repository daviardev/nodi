import { describe, expect, it } from 'vitest'
import { LOCAL_STORAGE_KEY } from '@/storage'
import {
  LocalStorageAdapter,
  createEmptyLocalState,
  parseLocalState,
  type StorageLike
} from '@/storage/local'
import { createWorkspaceStore, isQuotaResult } from './workspace'

class MemoryStorage implements StorageLike {
  map = new Map<string, string>()
  throwOnGet = false

  getItem(key: string): string | null {
    if (this.throwOnGet) throw new Error('sin acceso')
    return this.map.has(key) ? (this.map.get(key) ?? null) : null
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }

  removeItem(key: string): void {
    this.map.delete(key)
  }
}

function makeStore(storage = new MemoryStorage(), limitBytes?: number) {
  let tick = 0
  let idIndex = 0
  const ids = [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444444'
  ]
  const adapter = new LocalStorageAdapter({
    storage,
    limitBytes,
    newId: () => ids[idIndex++] ?? '55555555-5555-4555-8555-555555555555',
    now: () => new Date(Date.UTC(2026, 11, 29, 10, 0, tick++))
  })
  const store = createWorkspaceStore(() => adapter)
  return { store, adapter, storage }
}

describe('workspace store', () => {
  it('inicializa con nodos, uso y estado listo', async () => {
    const storage = new MemoryStorage()
    const first = makeStore(storage)
    await first.store.getState().init()
    await first.store.getState().createNode({ name: 'Uno', format: 'json' })

    const second = makeStore(storage)
    await second.store.getState().init()
    const state = second.store.getState()
    expect(state.status).toBe('ready')
    expect(state.nodes).toHaveLength(1)
    expect(state.nodes[0]?.name).toBe('Uno')
    expect(state.usage.usedBytes).toBeGreaterThan(0)
    expect(state.corrupt).toBeNull()
    await second.store.getState().init()
    expect(second.store.getState().status).toBe('ready')
  })

  it('crea, renombra, duplica, carga y elimina nodos actualizando el uso', async () => {
    const { store, storage } = makeStore()
    await store.getState().init()
    const initialUsage = store.getState().usage.usedBytes

    const created = await store.getState().createNode({ name: 'Original', format: 'json' })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    expect(store.getState().nodes.map((node) => node.name)).toEqual(['Original'])
    expect(store.getState().usage.usedBytes).toBeGreaterThan(initialUsage)

    const loaded = await store.getState().loadNode(created.value.id)
    expect(loaded.ok && loaded.value?.name).toBe('Original')
    const missing = await store.getState().loadNode('no-existe')
    expect(missing).toEqual({ ok: true, value: null })

    const renamed = await store.getState().renameNode(created.value.id, 'Renombrado')
    expect(renamed.ok && renamed.value.name).toBe('Renombrado')
    expect(store.getState().nodes[0]?.name).toBe('Renombrado')

    const duplicated = await store.getState().duplicateNode(created.value.id)
    expect(duplicated.ok).toBe(true)
    if (!duplicated.ok) return
    expect(duplicated.value.name).toBe('Renombrado (copia)')
    expect(duplicated.value.data).toEqual(created.value.data)
    expect(store.getState().nodes).toHaveLength(2)

    store.getState().requestDelete(duplicated.value)
    expect(store.getState().deleteTarget?.id).toBe(duplicated.value.id)
    const deleted = await store.getState().confirmDelete()
    expect(deleted.ok).toBe(true)
    expect(store.getState().nodes.map((node) => node.name)).toEqual(['Renombrado'])
    expect(store.getState().deleteTarget).toBeNull()
    expect(store.getState().deleteLoading).toBe(false)

    const persisted = parseLocalState(storage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(persisted.ok && persisted.state.nodes).toHaveLength(1)
  })

  it('cancela el borrado si no está cargando', async () => {
    const { store } = makeStore()
    await store.getState().init()
    const created = await store.getState().createNode({ name: 'Nodo', format: 'json' })
    if (!created.ok) return
    await store.getState().init()
    const summary = store.getState().nodes[0]
    if (!summary) return
    store.getState().requestDelete(summary)
    store.getState().cancelDelete()
    expect(store.getState().deleteTarget).toBeNull()
    expect(store.getState().nodes).toHaveLength(1)
  })

  it('crea desde plantilla clonando datos, formato y nombre', async () => {
    const { store } = makeStore()
    await store.getState().init()
    const result = await store.getState().createFromTemplate('usuarios')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.name).toBe('Lista de usuarios')
    expect(result.value.format).toBe('csv')
    expect(Array.isArray(result.value.data)).toBe(true)
    expect(store.getState().nodes[0]?.format).toBe('csv')

    const unknown = await store.getState().createFromTemplate('no_existe')
    expect(unknown.ok).toBe(false)
  })

  it('mapea errores de validación y devuelve códigos', async () => {
    const { store } = makeStore()
    await store.getState().init()
    const invalid = await store.getState().createNode({ name: '   ', format: 'json' })
    expect(invalid).toEqual({ ok: false, code: 'invalid_input' })
    expect(store.getState().lastError).toBeTruthy()
    store.getState().clearError()
    expect(store.getState().lastError).toBeNull()

    const missing = await store.getState().renameNode('no-existe', 'x')
    expect(missing).toEqual({ ok: false, code: 'node_not_found' })
    const duplicateMissing = await store.getState().duplicateNode('no-existe')
    expect(duplicateMissing).toEqual({ ok: false, code: 'node_not_found' })
  })

  it('al superar la cuota devuelve quota_exceeded, conserva nodos y abre el diálogo', async () => {
    const storage = new MemoryStorage()
    const emptyBytes = JSON.stringify(createEmptyLocalState()).length
    const { store } = makeStore(storage, emptyBytes + 80)
    await store.getState().init()
    const first = await store.getState().createNode({ name: 'Cabe', format: 'json' })
    // El primer nodo ya puede fallar según el tamaño del estado serializado.
    if (!first.ok) {
      expect(first).toEqual({ ok: false, code: 'quota_exceeded' })
    }
    const before = store.getState().nodes
    const big = await store.getState().createNode({
      name: 'Demasiado grande',
      format: 'json',
      data: { texto: 'x'.repeat(500) }
    })
    expect(big).toEqual({ ok: false, code: 'quota_exceeded' })
    expect(isQuotaResult(big)).toBe(true)
    expect(store.getState().nodes).toEqual(before)
    expect(store.getState().quota).not.toBeNull()
    expect(store.getState().quota?.limitBytes).toBe(emptyBytes + 80)
    store.getState().dismissQuota()
    expect(store.getState().quota).toBeNull()
  })

  it('gestiona el backup corrupto al cargar y permite descartarlo', async () => {
    const storage = new MemoryStorage()
    storage.setItem(LOCAL_STORAGE_KEY, '{ roto')
    const { store } = makeStore(storage)
    await store.getState().init()
    expect(store.getState().nodes).toEqual([])
    expect(store.getState().corrupt?.raw).toBe('{ roto')
    store.getState().dismissCorruptBackup()
    expect(store.getState().corrupt).toBeNull()
    // Al descartar y escribir de nuevo, el estado vuelve a ser válido.
    const created = await store.getState().createNode({ name: 'Nuevo', format: 'json' })
    expect(created.ok).toBe(true)
    const parsed = parseLocalState(storage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(parsed.ok && parsed.state.nodes).toHaveLength(1)
  })

  it('exporta un backup reimportable', async () => {
    const { store } = makeStore()
    await store.getState().init()
    await store.getState().createNode({ name: 'Respaldo', format: 'json', data: { a: 1 } })
    const backup = store.getState().exportBackup()
    expect(backup.ok).toBe(true)
    if (!backup.ok) return
    const parsed = parseLocalState(backup.value)
    expect(parsed.ok && parsed.state.nodes[0]?.name).toBe('Respaldo')
  })

  it('abre la hoja de creación y gestiona el aviso de auth', () => {
    const { store } = makeStore()
    store.getState().openCreateSheet('pedidos')
    expect(store.getState().createSheetOpen).toBe(true)
    expect(store.getState().createSheetTemplateId).toBe('pedidos')
    store.getState().closeCreateSheet()
    expect(store.getState().createSheetOpen).toBe(false)
    expect(store.getState().createSheetTemplateId).toBeNull()

    store.getState().openAuthNotice()
    expect(store.getState().authNoticeOpen).toBe(true)
    store.getState().closeAuthNotice()
    expect(store.getState().authNoticeOpen).toBe(false)
  })

  it('pasa a estado error si el almacenamiento no está disponible y se recupera al reintentar', async () => {
    const storage = new MemoryStorage()
    storage.throwOnGet = true
    const { store } = makeStore(storage)
    await store.getState().init()
    expect(store.getState().status).toBe('error')
    expect(store.getState().lastError).toBeTruthy()

    storage.throwOnGet = false
    await store.getState().init()
    expect(store.getState().status).toBe('ready')
  })

  it('refresh actualiza nodos y uso', async () => {
    const { store, adapter } = makeStore()
    await store.getState().init()
    await adapter.createNode({ name: 'Externo', format: 'json' })
    await store.getState().refresh()
    expect(store.getState().nodes.map((node) => node.name)).toEqual(['Externo'])
  })
})
