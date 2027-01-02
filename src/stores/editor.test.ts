import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'
import type { DataValue } from '@/domain/node/types'
import { AUTOSAVE_DEBOUNCE_MS, EDITOR_HISTORY_LIMIT, createEditorStore } from './editor'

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

const IDS = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333'
]

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

async function makeSetup(limitBytes?: number) {
  let tick = 0
  let idIndex = 0
  const storage = new MemoryStorage()
  const adapter = new LocalStorageAdapter({
    storage,
    limitBytes,
    newId: () => IDS[idIndex++] ?? (IDS[2] as string),
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))
  })
  const onSaved = vi.fn()
  const onSaveError = vi.fn()
  const store = createEditorStore({ adapter, onSaved, onSaveError })
  const node = await adapter.createNode({ name: 'Original', format: 'json', data: { a: 1 } })
  return { storage, adapter, store, node, onSaved, onSaveError }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('editor store: carga', () => {
  it('carga un nodo y deja estado limpio', async () => {
    const { store, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    const state = store.getState()
    expect(state.status).toBe('ready')
    expect(state.node).toEqual(node)
    expect(state.past).toEqual([])
    expect(state.future).toEqual([])
    expect(state.dirty).toBe(false)
    expect(state.saveStatus).toBe('saved')
  })

  it('marca not-found si no existe y error si el almacenamiento falla', async () => {
    const { store, storage } = await makeSetup()
    await store.getState().loadNode('inexistente')
    expect(store.getState().status).toBe('not-found')

    storage.throwOnGet = true
    const brokenStore = createEditorStore({ adapter: new LocalStorageAdapter({ storage }) })
    await brokenStore.getState().loadNode('inexistente')
    expect(brokenStore.getState().status).toBe('error')
    expect(brokenStore.getState().loadError).toBeTruthy()
  })

  it('ignora cargas obsoletas si se pide otro nodo antes de terminar', async () => {
    const { store, adapter, node } = await makeSetup()
    const second = await adapter.createNode({ name: 'Segundo', format: 'toml' })
    const firstLoad = store.getState().loadNode(node.id)
    const secondLoad = store.getState().loadNode(second.id)
    await Promise.all([firstLoad, secondLoad])
    expect(store.getState().node?.id).toBe(second.id)
    expect(store.getState().node?.name).toBe('Segundo')
  })
})

describe('editor store: edición y autosave', () => {
  it('autoguarda 600 ms después de la última edición', async () => {
    const { store, adapter, node, onSaved } = await makeSetup()
    await store.getState().loadNode(node.id)

    store.getState().setName('Renombrado')
    expect(store.getState().dirty).toBe(true)
    expect(store.getState().saveStatus).toBe('saving')

    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS - 1)
    expect((await adapter.getNode(node.id))?.name).toBe('Original')
    expect(onSaved).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await flushMicrotasks()
    expect((await adapter.getNode(node.id))?.name).toBe('Renombrado')
    expect(store.getState().saveStatus).toBe('saved')
    expect(store.getState().dirty).toBe(false)
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('reinicia el debounce con ediciones rápidas y guarda el último estado', async () => {
    const { store, adapter, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('A')
    await vi.advanceTimersByTimeAsync(400)
    store.getState().setName('B')
    await vi.advanceTimersByTimeAsync(400)
    expect((await adapter.getNode(node.id))?.name).toBe('Original')
    await vi.advanceTimersByTimeAsync(200)
    await flushMicrotasks()
    expect((await adapter.getNode(node.id))?.name).toBe('B')
  })

  it('actualiza formato y datos sin tocar los demás campos', async () => {
    const { store, adapter, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    const data: DataValue = { b: [1, 2, 3] }
    store.getState().setFormat('toml')
    store.getState().updateData(data)
    expect(store.getState().node?.format).toBe('toml')
    expect(store.getState().node?.data).toEqual(data)
    await store.getState().flushSave()
    const saved = await adapter.getNode(node.id)
    expect(saved?.format).toBe('toml')
    expect(saved?.data).toEqual(data)
    expect(saved?.name).toBe('Original')
  })

  it('flushSave cancela el temporizador y guarda de inmediato', async () => {
    const { store, adapter, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('Inmediato')
    await store.getState().flushSave()
    expect((await adapter.getNode(node.id))?.name).toBe('Inmediato')
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS)
    await flushMicrotasks()
    expect(store.getState().saveStatus).toBe('saved')
  })

  it('ignora setName/setFormat/updateData sin cambios o sin nodo cargado', async () => {
    const { store, node } = await makeSetup()
    store.getState().setName('Sin nodo')
    store.getState().undo()
    store.getState().redo()
    expect(store.getState().node).toBeNull()

    await store.getState().loadNode(node.id)
    store.getState().setName('Original')
    store.getState().setFormat('json')
    store.getState().updateData(store.getState().node?.data ?? null)
    expect(store.getState().dirty).toBe(false)
    expect(store.getState().past).toEqual([])
  })
})

describe('editor store: undo/redo', () => {
  it('deshace y rehace nombre, formato y datos', async () => {
    const { store, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('Nuevo')
    store.getState().setFormat('xml')
    store.getState().updateData({ x: 1 })

    store.getState().undo()
    expect(store.getState().node?.data).toEqual({ a: 1 })
    expect(store.getState().node?.format).toBe('xml')
    store.getState().undo()
    expect(store.getState().node?.format).toBe('json')
    expect(store.getState().node?.name).toBe('Nuevo')
    store.getState().undo()
    expect(store.getState().node?.name).toBe('Original')
    expect(store.getState().past).toEqual([])

    store.getState().redo()
    expect(store.getState().node?.name).toBe('Nuevo')
    store.getState().redo()
    expect(store.getState().node?.format).toBe('xml')
    store.getState().redo()
    expect(store.getState().node?.data).toEqual({ x: 1 })
    expect(store.getState().future).toEqual([])
  })

  it('una edición nueva limpia el futuro de redo', async () => {
    const { store, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('A')
    store.getState().setName('B')
    store.getState().undo()
    expect(store.getState().future).toHaveLength(1)
    store.getState().setName('C')
    expect(store.getState().future).toEqual([])
    expect(store.getState().node?.name).toBe('C')
  })

  it('limita el historial a 50 snapshots', async () => {
    const { store, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    for (let index = 1; index <= EDITOR_HISTORY_LIMIT + 8; index += 1) {
      store.getState().setName(`N${index}`)
    }
    expect(store.getState().past).toHaveLength(EDITOR_HISTORY_LIMIT)
    for (let index = 0; index < EDITOR_HISTORY_LIMIT + 5; index += 1) store.getState().undo()
    expect(store.getState().past).toEqual([])
    expect(store.getState().node?.name).toBe('N8')
  })

  it('deshacer programa autosave', async () => {
    const { store, adapter, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('Cambiado')
    store.getState().undo()
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS)
    await flushMicrotasks()
    expect((await adapter.getNode(node.id))?.name).toBe('Original')
    expect(store.getState().saveStatus).toBe('saved')
  })
})

describe('editor store: errores, concurrencia y salida', () => {
  it('propaga conflictos de baseUpdatedAt y conserva la edición local', async () => {
    const { store, adapter, node, onSaveError } = await makeSetup()
    await store.getState().loadNode(node.id)
    await adapter.updateNode(node.id, { name: 'Desde fuera' })
    store.getState().setName('Local')
    await store.getState().flushSave()
    expect(store.getState().saveStatus).toBe('error')
    expect(store.getState().saveError).toBe('conflict')
    expect(onSaveError).toHaveBeenCalledWith('conflict')
    expect((await adapter.getNode(node.id))?.name).toBe('Desde fuera')
    expect(store.getState().node?.name).toBe('Local')
  })

  it('marca error de cuota y avisa para abrir el diálogo', async () => {
    const { store, adapter, node, onSaveError } = await makeSetup(400)
    await store.getState().loadNode(node.id)
    store.getState().updateData({ grande: 'x'.repeat(600) })
    await store.getState().flushSave()
    expect(store.getState().saveStatus).toBe('error')
    expect(store.getState().saveError).toBe('quota_exceeded')
    expect(onSaveError).toHaveBeenCalledWith('quota_exceeded')
    expect((await adapter.getNode(node.id))?.data).toEqual({ a: 1 })
  })

  it('flush al salir / cargar otro nodo guarda los cambios pendientes del anterior', async () => {
    const { store, adapter, node } = await makeSetup()
    const second = await adapter.createNode({ name: 'Segundo', format: 'json' })
    await store.getState().loadNode(node.id)
    store.getState().setName('Pendiente')
    await store.getState().loadNode(second.id)
    expect((await adapter.getNode(node.id))?.name).toBe('Pendiente')
    expect((await adapter.getNode(second.id))?.name).toBe('Segundo')
    expect(store.getState().node?.name).toBe('Segundo')
    expect(store.getState().past).toEqual([])
  })

  it('reset limpia el nodo, historial y temporizador', async () => {
    const { store, adapter, node } = await makeSetup()
    await store.getState().loadNode(node.id)
    store.getState().setName('Sin guardar')
    store.getState().reset()
    expect(store.getState().node).toBeNull()
    expect(store.getState().past).toEqual([])
    expect(store.getState().status).toBe('idle')
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS)
    await flushMicrotasks()
    expect((await adapter.getNode(node.id))?.name).toBe('Original')
  })
})
