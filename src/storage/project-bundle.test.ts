import { describe, expect, it } from 'vitest'
import { LocalStorageAdapter, type StorageLike } from './local'
import { StorageError } from './adapter'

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
  return new LocalStorageAdapter({
    storage,
    newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    now: () => new Date(Date.UTC(2027, 0, 1, 12, 0, counter))
  })
}

describe('exportar e importar selección de proyecto', () => {
  it('exporta la selección e incluye nodos referenciados por las APIs', async () => {
    const adapter = makeAdapter()
    const pedidos = await adapter.createNode({
      name: 'Pedidos',
      format: 'json',
      data: [{ id: 1, nombre: 'Uno' }]
    })
    const otros = await adapter.createNode({ name: 'Otros', format: 'json', data: {} })
    const request = await adapter.createRequest({ name: 'Listar', url: 'https://api.test/pedidos' })
    const environment = await adapter.createEnvironment({ name: 'Local' })
    const template = await adapter.createCustomTemplate({
      name: 'Plantilla',
      format: 'json',
      data: { ok: true }
    })
    const api = await adapter.createApi({ name: 'Pedidos API', slug: 'pedidos' })
    await adapter.createEndpoint(api.id, {
      name: 'Listar',
      method: 'GET',
      path: '/pedidos',
      steps: [
        {
          id: 'leer',
          type: 'data.read',
          name: 'Leer pedidos',
          config: { nodeId: pedidos.id }
        },
        { id: 'ok', type: 'response', name: 'OK', config: { status: 200 } }
      ]
    })

    const bundleText = adapter.exportProjectBundle({
      apiIds: [api.id],
      requestIds: [request.id],
      environmentIds: [environment.id],
      templateIds: [template.id]
    })
    const bundle = JSON.parse(bundleText) as {
      kind: string
      version: number
      nodes: Array<{ id: string }>
      apis: Array<{ endpoints: Array<{ steps: Array<{ config: { nodeId?: string } }> }> }>
      requests: unknown[]
      environments: unknown[]
      templates: unknown[]
    }
    expect(bundle.kind).toBe('nodi-project-bundle')
    expect(bundle.version).toBe(1)
    expect(bundle.nodes.map((node) => node.id)).toEqual([pedidos.id])
    expect(bundle.nodes.some((node) => node.id === otros.id)).toBe(false)
    expect(bundle.requests).toHaveLength(1)
    expect(bundle.environments).toHaveLength(1)
    expect(bundle.templates).toHaveLength(1)
    expect(bundle.apis[0]?.endpoints[0]?.steps[0]?.config.nodeId).toBe(pedidos.id)
  })

  it('importa resolviendo colisiones y remapeando referencias de nodos en APIs', async () => {
    const storage = new MemoryStorage()
    const source = makeAdapter(storage)
    const node = await source.createNode({
      name: 'Pedidos',
      format: 'json',
      data: [{ id: 1 }]
    })
    const request = await source.createRequest({ name: 'Listar', url: 'https://api.test/pedidos' })
    const environment = await source.createEnvironment({ name: 'Local' })
    const template = await source.createCustomTemplate({
      name: 'Plantilla',
      format: 'json',
      data: { ok: true }
    })
    const api = await source.createApi({ name: 'Pedidos API', slug: 'pedidos' })
    await source.createEndpoint(api.id, {
      name: 'Listar',
      method: 'GET',
      path: '/pedidos',
      steps: [
        {
          id: 'leer',
          type: 'data.read',
          name: 'Leer',
          config: { nodeId: node.id }
        },
        { id: 'ok', type: 'response', name: 'OK', config: { status: 200 } }
      ]
    })
    const bundleText = source.exportProjectBundle({
      apiIds: [api.id],
      requestIds: [request.id],
      environmentIds: [environment.id],
      templateIds: [template.id]
    })

    const summary = await source.importProjectBundle(bundleText)
    expect(summary).toEqual({ nodes: 1, requests: 1, environments: 1, apis: 1, templates: 1 })
    const nodes = await source.listNodes()
    expect(nodes).toHaveLength(2)
    const importedNode = nodes.find((item) => item.id !== node.id)
    expect(importedNode?.name).toBe('Pedidos')
    const apis = await source.listApis()
    expect(apis.map((item) => item.slug).sort()).toEqual(['pedidos', 'pedidos-2'])
    const importedApi = apis.find((item) => item.slug === 'pedidos-2')
    const fullImported = importedApi ? await source.getApi(importedApi.id) : null
    const importedEndpoint = fullImported?.endpoints[0]
    expect(importedEndpoint?.id).not.toBe(api.id)
    expect(importedEndpoint?.apiId).toBe(importedApi?.id)
    expect(importedEndpoint?.steps[0]?.config.nodeId).toBe(importedNode?.id)
    expect(importedEndpoint?.steps[0]?.config.nodeId).not.toBe(node.id)
    expect(await source.listRequests()).toHaveLength(2)
    expect(await source.listEnvironments()).toHaveLength(2)
    expect(await source.listCustomTemplates()).toHaveLength(2)
    expect(new Set((await source.listCustomTemplates()).map((item) => item.id)).size).toBe(2)
  })

  it('rechaza bundles inválidos con StorageError', async () => {
    const adapter = makeAdapter()
    await expect(adapter.importProjectBundle('no-json')).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.importProjectBundle('{"kind":"otro"}')).rejects.toBeInstanceOf(
      StorageError
    )
  })
})
