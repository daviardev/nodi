import { describe, expect, it } from 'vitest'
import { MemoryDataStore } from '@/runtime/data-store'
import { runFlow } from './engine'
import { validateFlow } from './validate'
import type { FlowStep, RunContext } from './types'
import { DEFAULT_RUN_LIMITS } from './limits'

function makeContext(): RunContext {
  return {
    request: { method: 'GET', path: '/demo', params: {}, query: {}, headers: {}, body: null },
    steps: {},
    data: new MemoryDataStore({
      pedidos: [
        { id: 1, cliente: 'Ana', total: 50 },
        { id: 2, cliente: 'Luis', total: 10 },
        { id: 3, cliente: 'Marta', total: 80 }
      ],
      config: { host: 'api.dev', port: 8443 }
    }),
    secrets: {},
    fetch: (async () => {
      throw new Error('fetch no usado')
    }) as unknown as typeof fetch,
    now: () => new Date('2026-12-29T12:00:00.000Z'),
    newId: () => 'id-1',
    limits: DEFAULT_RUN_LIMITS
  }
}

function step(id: string, type: FlowStep['type'], config: Record<string, unknown>): FlowStep {
  return { id, name: id, type, config }
}

describe('pasos extra: find, map y count', () => {
  it('transform.find devuelve el primer elemento que cumple o null', async () => {
    const found = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('buscar', 'transform.find', {
          array: '{{steps.leer.output}}',
          field: 'cliente',
          op: 'eq',
          value: 'Luis'
        }),
        step('responder', 'response', { status: 200, body: '{{steps.buscar.output}}' })
      ],
      makeContext()
    )
    expect(found.status).toBe(200)
    expect(found.body).toEqual({ id: 2, cliente: 'Luis', total: 10 })

    const missing = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('buscar', 'transform.find', {
          array: '{{steps.leer.output}}',
          field: 'total',
          op: 'gt',
          value: 500
        }),
        step('responder', 'response', { status: 404, body: '{{steps.buscar.output}}' })
      ],
      makeContext()
    )
    expect(missing.status).toBe(404)
    expect(missing.body).toBeNull()
  })

  it('transform.map transforma cada elemento con loop.item y loop.index', async () => {
    const result = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('mapear', 'transform.map', {
          array: '{{steps.leer.output}}',
          map: {
            posicion: '{{loop.index}}',
            etiqueta: '{{loop.item.cliente}} #{{loop.index}}',
            total: '{{loop.item.total}}'
          }
        }),
        step('responder', 'response', { status: 200, body: '{{steps.mapear.output}}' })
      ],
      makeContext()
    )
    expect(result.status).toBe(200)
    expect(result.body).toEqual([
      { posicion: 0, etiqueta: 'Ana #0', total: 50 },
      { posicion: 1, etiqueta: 'Luis #1', total: 10 },
      { posicion: 2, etiqueta: 'Marta #2', total: 80 }
    ])
  })

  it('transform.map falla si el arreglo no es un arreglo o supera el límite', async () => {
    const invalid = await runFlow(
      [
        step('mapear', 'transform.map', {
          array: 'no-es-arreglo',
          map: { x: '{{loop.item}}' }
        }),
        step('responder', 'response', { status: 200, body: null })
      ],
      makeContext()
    )
    expect(invalid.status).toBe(500)

    const limited = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'many' }),
        step('mapear', 'transform.map', {
          array: '{{steps.leer.output}}',
          map: { x: '{{loop.item}}' }
        }),
        step('responder', 'response', { status: 200, body: null })
      ],
      {
        ...makeContext(),
        limits: { ...DEFAULT_RUN_LIMITS, maxLoopIterations: 2 },
        data: new MemoryDataStore({ many: [1, 2, 3, 4, 5] })
      }
    )
    expect(limited.status).toBe(500)
  })

  it('data.count cuenta arreglos y claves de un objeto', async () => {
    const result = await runFlow(
      [
        step('contar', 'data.count', { nodeId: 'pedidos' }),
        step('config', 'data.count', { nodeId: 'config' }),
        step('responder', 'response', {
          status: 200,
          body: { pedidos: '{{steps.contar.output}}', claves: '{{steps.config.output}}' }
        })
      ],
      makeContext()
    )
    expect(result.body).toEqual({ pedidos: 3, claves: 2 })

    const filtered = await runFlow(
      [
        step('config', 'data.count', { nodeId: 'config', path: ['host'] }),
        step('responder', 'response', { status: 200, body: '{{steps.config.output}}' })
      ],
      makeContext()
    )
    expect(filtered.body).toBe(1)
  })

  it('validateFlow acepta transform.map con loop.item y rechaza variables no definidas', () => {
    const valid = validateFlow([
      step('leer', 'data.read', { nodeId: 'pedidos' }),
      step('mapear', 'transform.map', {
        array: '{{steps.leer.output}}',
        map: { nombre: '{{loop.item.cliente}}' }
      }),
      step('responder', 'response', { status: 200, body: '{{steps.mapear.output}}' })
    ])
    expect(valid.ok).toBe(true)

    const invalid = validateFlow([
      step('mapear', 'transform.map', { array: '{{request.body}}', map: { x: '{{loop.otro}}' } }),
      step('responder', 'response', { status: 200, body: null })
    ])
    expect(invalid.issues.some((issue) => issue.code === 'unknown_loop_var')).toBe(true)
  })
})
