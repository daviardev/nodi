import { describe, expect, it } from 'vitest'
import { FLOW_ERROR_CODES } from '@/domain/flows/errors'
import type { FlowStep } from '@/domain/flows/types'
import { MemoryDataStore } from './data-store'
import { runEndpointLocal } from './local'
import { LocalStorageAdapter, type StorageLike } from '@/storage/local'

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

function makeStore() {
  let id = 0
  return new MemoryDataStore(
    {
      pedidos: [
        { id: 1, cliente: 'Ana', total: 50, estado: 'pagado' },
        { id: 2, cliente: 'Luis', total: 10, estado: 'pendiente' },
        { id: 3, cliente: 'Marta', total: 80, estado: 'pagado' }
      ],
      config: { moneda: 'EUR', activa: true },
      primitivo: 'hola'
    },
    { newId: () => `nuevo-${++id}` }
  )
}

describe('MemoryDataStore', () => {
  it('lee con path, filtro, orden, offset y limit sin mutar los datos', async () => {
    const store = makeStore()
    expect(await store.read({ nodeId: 'config' })).toEqual({ moneda: 'EUR', activa: true })
    expect(await store.read({ nodeId: 'config', path: ['moneda'] })).toBe('EUR')

    const filtered = await store.read({
      nodeId: 'pedidos',
      filter: { field: 'estado', op: 'eq', value: 'pagado' },
      sort: { field: 'total', dir: 'desc' }
    })
    expect(filtered).toEqual([
      { id: 3, cliente: 'Marta', total: 80, estado: 'pagado' },
      { id: 1, cliente: 'Ana', total: 50, estado: 'pagado' }
    ])

    const paged = await store.read({ nodeId: 'pedidos', offset: 1, limit: 1 })
    expect(paged).toEqual([{ id: 2, cliente: 'Luis', total: 10, estado: 'pendiente' }])

    const array = await store.read({ nodeId: 'pedidos' })
    expect(Array.isArray(array) && array).toHaveLength(3)
    expect(await store.read({ nodeId: 'pedidos', path: [0, 'cliente'] })).toBe('Ana')
  })

  it('devuelve errores tipados para nodo inexistente, destino inválido o filtro no arreglo', async () => {
    const store = makeStore()
    await expect(store.read({ nodeId: 'no-existe' })).rejects.toMatchObject({
      code: FLOW_ERROR_CODES.notFound
    })
    await expect(store.read({ nodeId: 'pedidos', path: ['no'] })).rejects.toMatchObject({
      code: FLOW_ERROR_CODES.invalidTarget
    })
    await expect(
      store.read({ nodeId: 'config', filter: { field: 'a', op: 'eq', value: 1 } })
    ).rejects.toMatchObject({ code: FLOW_ERROR_CODES.invalidArray })
  })

  it('crea registros con id asignado o respeta el existente', async () => {
    const store = makeStore()
    const created = await store.create({
      nodeId: 'pedidos',
      record: { cliente: 'Eva', total: 20 }
    })
    expect(created).toEqual({ cliente: 'Eva', total: 20, id: 'nuevo-1' })
    const withId = await store.create({
      nodeId: 'pedidos',
      idField: 'codigo',
      record: { codigo: 'ABC', cliente: 'Leo' }
    })
    expect(withId).toEqual({ codigo: 'ABC', cliente: 'Leo' })
    expect(((await store.read({ nodeId: 'pedidos' })) as unknown[]).length).toBe(5)

    const merged = await store.create({
      nodeId: 'config',
      record: { idioma: 'es' }
    })
    expect(merged).toEqual({ moneda: 'EUR', activa: true, idioma: 'es' })
    expect(await store.read({ nodeId: 'config' })).toEqual({
      moneda: 'EUR',
      activa: true,
      idioma: 'es'
    })
  })

  it('actualiza por id con comparación laxa número/texto y falla con not_found', async () => {
    const store = makeStore()
    const updated = await store.update({
      nodeId: 'pedidos',
      id: '2',
      patch: { estado: 'pagado' }
    })
    expect(updated).toEqual({ id: 2, cliente: 'Luis', total: 10, estado: 'pagado' })
    await expect(
      store.update({ nodeId: 'pedidos', id: 99, patch: { estado: 'x' } })
    ).rejects.toMatchObject({ code: FLOW_ERROR_CODES.notFound })

    const merged = await store.update({ nodeId: 'config', id: 'x', patch: { activa: false } })
    expect(merged).toEqual({ moneda: 'EUR', activa: false })
  })

  it('elimina registros por id y rechaza destinos no arreglo', async () => {
    const store = makeStore()
    expect(await store.delete({ nodeId: 'pedidos', id: '1' })).toEqual({
      deleted: true,
      id: 1
    })
    expect(((await store.read({ nodeId: 'pedidos' })) as unknown[]).length).toBe(2)
    await expect(store.delete({ nodeId: 'pedidos', id: 99 })).rejects.toMatchObject({
      code: FLOW_ERROR_CODES.notFound
    })
    await expect(store.delete({ nodeId: 'config', id: 1 })).rejects.toMatchObject({
      code: FLOW_ERROR_CODES.invalidTarget
    })
    await expect(store.create({ nodeId: 'primitivo', record: { a: 1 } })).rejects.toMatchObject({
      code: FLOW_ERROR_CODES.invalidTarget
    })
  })

  it('rechaza registros no JSON-safe o que no son objetos', async () => {
    const store = makeStore()
    await expect(
      store.create({ nodeId: 'pedidos', record: { mal: Number.NaN } })
    ).rejects.toMatchObject({ code: FLOW_ERROR_CODES.invalidInput })
    await expect(
      store.update({ nodeId: 'pedidos', id: 1, patch: { mal: undefined as never } })
    ).rejects.toMatchObject({ code: FLOW_ERROR_CODES.invalidInput })
  })

  it('copia los datos iniciales y las salidas para evitar mutaciones externas', async () => {
    const initial = { lista: [{ id: 1 }] }
    const store = new MemoryDataStore(initial)
    initial.lista[0].id = 99
    expect(await store.read({ nodeId: 'lista' })).toEqual([{ id: 1 }])

    const output = (await store.read({ nodeId: 'lista' })) as Array<{ id: number }>
    output[0]!.id = 5
    expect(await store.read({ nodeId: 'lista' })).toEqual([{ id: 1 }])
  })
})

describe('runEndpointLocal', () => {
  it('ejecuta un flujo sobre una copia sandbox sin modificar los nodos originales', async () => {
    const original = {
      id: 'n1',
      data: [{ id: 1, nombre: 'Ana' }]
    }
    const steps: FlowStep[] = [
      {
        id: 'crear',
        name: 'Crear',
        type: 'data.create',
        config: { nodeId: 'n1', record: { nombre: 'Luis' } }
      },
      { id: 'leer', name: 'Leer', type: 'data.read', config: { nodeId: 'n1' } },
      {
        id: 'resp',
        name: 'Responder',
        type: 'response',
        config: { status: 201, body: '{{steps.leer.output}}', format: 'json' }
      }
    ]
    const result = await runEndpointLocal(
      { steps },
      { method: 'POST', path: '/', params: {}, query: {}, headers: {}, body: null },
      {
        nodes: [original],
        newId: () => 'fixed-id',
        now: () => new Date('2026-12-29T12:00:00.000Z')
      }
    )
    expect(result.status).toBe(201)
    expect(result.body).toEqual([
      { id: 1, nombre: 'Ana' },
      { nombre: 'Luis', id: 'fixed-id' }
    ])
    expect(original.data).toEqual([{ id: 1, nombre: 'Ana' }])
  })

  it('lee nodos desde el adaptador local y no persiste mutaciones', async () => {
    const storage = new MemoryStorage()
    let tick = 0
    const adapter = new LocalStorageAdapter({
      storage,
      newId: () => '11111111-1111-4111-8111-111111111111',
      now: () => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))
    })
    const node = await adapter.createNode({ name: 'pedidos', format: 'json', data: [{ id: 1 }] })
    const result = await runEndpointLocal(
      {
        steps: [
          {
            id: 'crear',
            name: 'Crear',
            type: 'data.create',
            config: { nodeId: node.id, record: { id: 2 } }
          },
          {
            id: 'resp',
            name: 'Resp',
            type: 'response',
            config: { status: 200, body: '{{steps.crear.output}}', format: 'json' }
          }
        ]
      },
      { method: 'POST', path: '/', params: {}, query: {}, headers: {}, body: null },
      { adapter }
    )
    expect(result.body).toEqual({ id: 2 })
    expect((await adapter.getNode(node.id))?.data).toEqual([{ id: 1 }])
  })
})
