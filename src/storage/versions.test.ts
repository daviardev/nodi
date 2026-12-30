import { describe, expect, it } from 'vitest'
import { LocalStorageAdapter, type StorageLike } from './local'

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>()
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
  const storage = new MemoryStorage()
  let tick = 0
  let id = 0
  const pad = (value: number) => String(value).padStart(12, '0')
  const adapter = new LocalStorageAdapter({
    storage,
    newId: () => `00000000-0000-4000-8000-${pad(++id)}`,
    now: () => new Date(Date.UTC(2026, 11, 29, 10, 0, tick++))
  })
  return { adapter, storage }
}

describe('historial de versiones local de nodos', () => {
  it('guarda versiones, las lista por fecha descendente y sobrevive a recarga', async () => {
    const { adapter, storage } = makeAdapter()
    const node = await adapter.createNode({ name: 'Config', format: 'json', data: { a: 1 } })
    const v1 = await adapter.createNodeVersion(node.id)
    expect(v1).toMatchObject({ nodeId: node.id, name: 'Config', format: 'json', data: { a: 1 } })
    await adapter.updateNode(node.id, { data: { a: 2 }, name: 'Config 2' })
    const v2 = await adapter.createNodeVersion(node.id)

    const reloaded = new LocalStorageAdapter({ storage })
    const versions = await reloaded.listNodeVersions(node.id)
    expect(versions.map((item) => item.id)).toEqual([v2.id, v1.id])
    expect(versions[0]?.data).toEqual({ a: 2 })
    expect(versions[0]?.name).toBe('Config 2')
  })

  it('guarda etiquetas opcionales y las conserva al recargar', async () => {
    const { adapter, storage } = makeAdapter()
    const node = await adapter.createNode({ name: 'Config', format: 'json', data: { a: 1 } })
    const version = await adapter.createNodeVersion(node.id, '  antes de limpiar  ')
    expect(version.label).toBe('antes de limpiar')
    const plain = await adapter.createNodeVersion(node.id, '   ')
    expect(plain.label).toBeUndefined()
    const reloaded = new LocalStorageAdapter({ storage })
    const versions = await reloaded.listNodeVersions(node.id)
    expect(versions.find((item) => item.id === version.id)?.label).toBe('antes de limpiar')
  })

  it('restaura una versión y guarda automáticamente el estado actual como copia', async () => {
    const { adapter } = makeAdapter()
    const node = await adapter.createNode({ name: 'Config', format: 'json', data: { a: 1 } })
    const v1 = await adapter.createNodeVersion(node.id)
    await adapter.updateNode(node.id, { name: 'Config v2', data: { a: 2 }, format: 'toml' })

    const restored = await adapter.restoreNodeVersion(v1.id)
    expect(restored.name).toBe('Config')
    expect(restored.format).toBe('json')
    expect(restored.data).toEqual({ a: 1 })
    expect((await adapter.getNode(node.id))?.data).toEqual({ a: 1 })

    const versions = await adapter.listNodeVersions(node.id)
    expect(versions).toHaveLength(2)
    expect(versions.some((item) => item.name === 'Config v2' && item.format === 'toml')).toBe(true)

    await expect(adapter.restoreNodeVersion('no-existe')).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })

  it('limita a 20 versiones por nodo y elimina versiones al borrar el nodo o limpiar nodos', async () => {
    const { adapter } = makeAdapter()
    const node = await adapter.createNode({ name: 'Grande', format: 'json', data: {} })
    for (let index = 0; index < 25; index += 1) {
      await adapter.updateNode(node.id, { data: { index } })
      await adapter.createNodeVersion(node.id)
    }
    const versions = await adapter.listNodeVersions(node.id)
    expect(versions).toHaveLength(20)
    expect(versions[0]?.data).toEqual({ index: 24 })

    const deleted = versions[0]!
    await adapter.deleteNodeVersion(deleted.id)
    expect(await adapter.listNodeVersions(node.id)).toHaveLength(19)

    await adapter.deleteNode(node.id)
    expect(await adapter.listNodeVersions(node.id)).toEqual([])
  })

  it('limpia versiones con clearData nodes y rechaza nodos inexistentes', async () => {
    const { adapter } = makeAdapter()
    const node = await adapter.createNode({ name: 'A', format: 'json', data: {} })
    await adapter.createNodeVersion(node.id)
    const breakdown = await adapter.getStorageBreakdown()
    expect(breakdown.versions).toBeGreaterThan(0)
    expect(breakdown.nodes).toBeGreaterThan(0)
    await adapter.clearData('versions')
    expect(await adapter.listNodeVersions(node.id)).toEqual([])
    expect((await adapter.getDataSummary()).versions).toBe(0)
    await adapter.createNodeVersion(node.id)
    await adapter.clearData('nodes')
    expect(await adapter.listNodeVersions(node.id)).toEqual([])
    await expect(adapter.createNodeVersion('no-existe')).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })
})
