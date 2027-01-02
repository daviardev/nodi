import { describe, expect, it } from 'vitest'
import { DEFAULT_WORKSPACE_SETTINGS, type StorageLike } from './index'
import { LocalStorageAdapter } from './local'
import { parseWorkspaceSettings } from './settings-schema'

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

function makeAdapter(storage = new MemoryStorage(), limitBytes?: number) {
  let tick = 0
  let counter = 0
  const pad = (value: number) => String(value).padStart(12, '0')
  const adapter = new LocalStorageAdapter({
    storage,
    limitBytes,
    newId: () => `00000000-0000-4000-8000-${pad(++counter)}`,
    now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))
  })
  return { adapter, storage }
}

async function seedAll(adapter: LocalStorageAdapter) {
  await adapter.createNode({ name: 'Nodo A', format: 'json', data: { a: 1 } })
  await adapter.createRequest({ name: 'Petición A', url: 'https://api.dev/a' })
  await adapter.createEnvironment({ name: 'Local', variables: [] })
  const api = await adapter.createApi({ name: 'Demo API', slug: 'demo-api' })
  await adapter.createEndpoint(api.id, { name: 'Listar', method: 'GET', path: '/demo' })
  return api
}

describe('ajustes y gestión de datos locales', () => {
  it('normaliza preferencias por defecto y permite leer, actualizar y persistir', async () => {
    expect(parseWorkspaceSettings(undefined)).toEqual(DEFAULT_WORKSPACE_SETTINGS)
    expect(parseWorkspaceSettings({ defaultFormat: 'csv', desconocido: true })).toEqual({
      defaultFormat: 'csv',
      defaultEditorView: 'tree',
      theme: 'light',
      reduceMotion: false,
      language: 'es',
      autoVersions: false
    })

    const { adapter, storage } = makeAdapter()
    expect(await adapter.getSettings()).toEqual(DEFAULT_WORKSPACE_SETTINGS)

    const updated = await adapter.updateSettings({
      defaultFormat: 'toml',
      defaultEditorView: 'code',
      theme: 'dark',
      reduceMotion: true,
      language: 'es',
      autoVersions: false
    })
    expect(updated).toEqual({
      defaultFormat: 'toml',
      defaultEditorView: 'code',
      theme: 'dark',
      reduceMotion: true,
      language: 'es',
      autoVersions: false
    })
    expect(await adapter.getSettings()).toEqual(updated)
    await expect(adapter.updateSettings({ defaultFormat: 'yaml' as never })).rejects.toMatchObject({
      code: 'invalid_input'
    })

    const reloaded = new LocalStorageAdapter({ storage })
    expect(await reloaded.getSettings()).toEqual(updated)
    expect(await reloaded.resetSettings()).toEqual(DEFAULT_WORKSPACE_SETTINGS)
    expect(await reloaded.getSettings()).toEqual(DEFAULT_WORKSPACE_SETTINGS)
  })

  it('calcula el resumen de datos locales con endpoints y bytes', async () => {
    const { adapter } = makeAdapter()
    const empty = await adapter.getDataSummary()
    expect(empty).toMatchObject({
      nodes: 0,
      requests: 0,
      environments: 0,
      apis: 0,
      endpoints: 0,
      limitBytes: 5 * 1024 * 1024
    })
    expect(empty.usedBytes).toBeGreaterThan(0)

    await seedAll(adapter)
    const summary = await adapter.getDataSummary()
    expect(summary).toMatchObject({
      nodes: 1,
      requests: 1,
      environments: 1,
      apis: 1,
      endpoints: 1
    })
    expect(summary.usedBytes).toBeGreaterThan(empty.usedBytes)
  })

  it('borra por ámbitos (nodos, playground, APIs o todo) sin tocar el resto', async () => {
    const { adapter } = makeAdapter()
    await seedAll(adapter)

    await adapter.clearData('nodes')
    expect(await adapter.listNodes()).toHaveLength(0)
    expect(await adapter.listRequests()).toHaveLength(1)
    expect(await adapter.listApis()).toHaveLength(1)

    await adapter.clearData('playground')
    expect(await adapter.listRequests()).toHaveLength(0)
    expect(await adapter.listEnvironments()).toHaveLength(0)
    expect(await adapter.listApis()).toHaveLength(1)

    await adapter.clearData('apis')
    expect(await adapter.listApis()).toHaveLength(0)
    expect((await adapter.getDataSummary()).apis).toBe(0)

    await seedAll(adapter)
    await adapter.updateSettings({ reduceMotion: true })
    await adapter.clearData('all')
    expect(await adapter.getDataSummary()).toMatchObject({
      nodes: 0,
      requests: 0,
      environments: 0,
      apis: 0,
      endpoints: 0
    })
    expect(await adapter.getSettings()).toEqual(DEFAULT_WORKSPACE_SETTINGS)
  })

  it('exporta y restaura backup validado reemplazando todo el estado', async () => {
    const { adapter } = makeAdapter()
    await seedAll(adapter)
    await adapter.updateSettings({ defaultFormat: 'xml', reduceMotion: true })
    const backup = adapter.exportBackup()

    await adapter.clearData('all')
    expect((await adapter.getDataSummary()).nodes).toBe(0)

    await adapter.restoreBackup(backup)
    expect(await adapter.getDataSummary()).toMatchObject({
      nodes: 1,
      requests: 1,
      environments: 1,
      apis: 1,
      endpoints: 1
    })
    expect(await adapter.getSettings()).toEqual({
      defaultFormat: 'xml',
      defaultEditorView: 'tree',
      theme: 'light',
      reduceMotion: true,
      language: 'es',
      autoVersions: false
    })

    await expect(adapter.restoreBackup('{no es json')).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.restoreBackup('{"version":99}')).rejects.toMatchObject({
      code: 'unsupported_version'
    })
    // Un backup inválido no altera el estado actual
    expect((await adapter.getDataSummary()).nodes).toBe(1)
  })

  it('no deja cambios a medias si restaurar un backup excede la cuota', async () => {
    const { adapter } = makeAdapter(new MemoryStorage(), 2000)
    await adapter.createNode({ name: 'A', format: 'json', data: { a: 1 } })
    const backup = adapter.exportBackup()
    await adapter.createNode({ name: 'B', format: 'json', data: { b: 2 } })
    const before = await adapter.getDataSummary()

    const tight = new LocalStorageAdapter({
      storage: new MemoryStorage(),
      limitBytes: 50
    })
    await expect(tight.restoreBackup(backup)).rejects.toMatchObject({ code: 'quota_exceeded' })
    expect((await tight.getDataSummary()).nodes).toBe(0)
    expect(before.nodes).toBe(2)
  })
})
