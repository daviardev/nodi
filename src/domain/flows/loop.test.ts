import { describe, expect, it } from 'vitest'
import { MemoryDataStore } from '@/runtime/data-store'
import { runFlow } from './engine'
import { FLOW_ERROR_CODES } from './errors'
import { DEFAULT_RUN_LIMITS } from './limits'
import { validateFlow } from './validate'
import type { FlowStep, RunContext } from './types'

function makeContext(overrides: Partial<RunContext> = {}): RunContext {
  return {
    request: {
      method: 'POST',
      path: '/demo',
      params: {},
      query: {},
      headers: {},
      body: null
    },
    steps: {},
    data: new MemoryDataStore({
      pedidos: [
        { id: 1, cliente: 'Ana', total: 50 },
        { id: 2, cliente: 'Luis', total: 10 },
        { id: 3, cliente: 'Marta', total: 80 }
      ]
    }),
    secrets: {},
    fetch: (async () => {
      throw new Error('fetch no usado')
    }) as unknown as typeof fetch,
    now: () => new Date('2026-12-29T12:00:00.000Z'),
    newId: () => 'id-1',
    limits: DEFAULT_RUN_LIMITS,
    ...overrides
  }
}

function step(id: string, type: FlowStep['type'], config: Record<string, unknown>): FlowStep {
  return { id, name: id, type, config }
}

describe('loop: bucles sobre arreglos', () => {
  it('recorre un data.read y expone loop.item / loop.index en cada iteración', async () => {
    const result = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('recorrer', 'loop', {
          items: '{{steps.leer.output}}',
          steps: [
            step('armar', 'transform.set', {
              map: {
                cliente: '{{loop.item.cliente}}',
                posicion: '{{loop.index}}'
              }
            })
          ]
        }),
        step('responder', 'response', {
          status: 200,
          body: '{{steps.recorrer.output}}',
          format: 'json'
        })
      ],
      makeContext()
    )

    expect(result.status).toBe(200)
    expect(result.body).toEqual([
      { cliente: 'Ana', posicion: 0 },
      { cliente: 'Luis', posicion: 1 },
      { cliente: 'Marta', posicion: 2 }
    ])
    expect(result.trace.filter((entry) => entry.stepId === 'armar')).toHaveLength(3)
    expect(result.trace.find((entry) => entry.stepId === 'recorrer')?.ok).toBe(true)
  })

  it('soporta nombres personalizados y bucles anidados conservando el ámbito exterior', async () => {
    const result = await runFlow(
      [
        step('exterior', 'loop', {
          items: '{{request.body.grupos}}',
          itemName: 'grupo',
          indexName: 'gi',
          steps: [
            step('interior', 'loop', {
              items: '{{loop.grupo.valores}}',
              itemName: 'valor',
              indexName: 'vi',
              steps: [
                step('fila', 'transform.set', {
                  map: {
                    grupo: '{{loop.grupo.nombre}}',
                    grupoIdx: '{{loop.gi}}',
                    valor: '{{loop.valor}}',
                    valorIdx: '{{loop.vi}}'
                  }
                })
              ]
            })
          ]
        }),
        step('responder', 'response', {
          status: 200,
          body: '{{steps.exterior.output}}',
          format: 'json'
        })
      ],
      makeContext({
        request: {
          method: 'POST',
          path: '/demo',
          params: {},
          query: {},
          headers: {},
          body: {
            grupos: [
              { nombre: 'A', valores: [10, 20] },
              { nombre: 'B', valores: [30] }
            ]
          }
        }
      })
    )

    expect(result.status).toBe(200)
    expect(result.body).toEqual([
      [
        { grupo: 'A', grupoIdx: 0, valor: 10, valorIdx: 0 },
        { grupo: 'A', grupoIdx: 0, valor: 20, valorIdx: 1 }
      ],
      [{ grupo: 'B', grupoIdx: 1, valor: 30, valorIdx: 0 }]
    ])
  })

  it('devuelve invalid_array si items no resuelve a un arreglo', async () => {
    const result = await runFlow(
      [
        step('recorrer', 'loop', {
          items: '{{request.body}}',
          steps: [step('armar', 'transform.set', { map: { a: 1 } })]
        }),
        step('responder', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext({
        request: {
          method: 'POST',
          path: '/demo',
          params: {},
          query: {},
          headers: {},
          body: { no: 'arreglo' }
        }
      })
    )
    expect(result.status).toBe(500)
    expect(result.body).toMatchObject({
      error: { code: FLOW_ERROR_CODES.invalidArray }
    })
  })

  it('respeta maxIterations del paso y el límite global de iteraciones', async () => {
    const steps: FlowStep[] = [
      step('recorrer', 'loop', {
        items: [1, 2, 3],
        maxIterations: 2,
        steps: [step('eco', 'transform.set', { map: { v: '{{loop.item}}' } })]
      }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    const limited = await runFlow(steps, makeContext())
    expect(limited.status).toBe(500)
    expect(limited.body).toMatchObject({ error: { code: FLOW_ERROR_CODES.loopLimit } })

    const globalStep: FlowStep[] = [
      step('recorrer', 'loop', {
        items: [1, 2, 3],
        steps: [step('eco', 'transform.set', { map: { v: '{{loop.item}}' } })]
      }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    const globalLimited = await runFlow(
      globalStep,
      makeContext({ limits: { ...DEFAULT_RUN_LIMITS, maxLoopIterations: 2 } })
    )
    expect(globalLimited.status).toBe(500)
    expect(globalLimited.body).toMatchObject({ error: { code: FLOW_ERROR_CODES.loopLimit } })
  })

  it('cuenta los pasos del cuerpo en el límite global de pasos', async () => {
    const result = await runFlow(
      [
        step('recorrer', 'loop', {
          items: [1, 2, 3, 4],
          steps: [step('eco', 'transform.set', { map: { v: '{{loop.item}}' } })]
        }),
        step('responder', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext({ limits: { ...DEFAULT_RUN_LIMITS, maxSteps: 3 } })
    )
    expect(result.status).toBe(500)
    expect(result.body).toMatchObject({ error: { code: FLOW_ERROR_CODES.stepsLimit } })
  })

  it('un response dentro del bucle termina la ejecución con la primera respuesta', async () => {
    const result = await runFlow(
      [
        step('recorrer', 'loop', {
          items: ['a', 'b', 'c'],
          steps: [
            step('responder', 'response', {
              status: 201,
              body: { valor: '{{loop.item}}' },
              format: 'json'
            })
          ]
        })
      ],
      makeContext()
    )
    expect(result.status).toBe(201)
    expect(result.body).toEqual({ valor: 'a' })
    expect(result.trace.filter((entry) => entry.stepId === 'responder')).toHaveLength(1)
  })
})

describe('validateFlow: validación de bucles', () => {
  const base: FlowStep[] = [
    step('leer', 'data.read', { nodeId: 'pedidos' }),
    step('recorrer', 'loop', {
      items: '{{steps.leer.output}}',
      itemName: 'pedido',
      indexName: 'pos',
      steps: [
        step('armar', 'transform.set', {
          map: { cliente: '{{loop.pedido.cliente}}', pos: '{{loop.pos}}' }
        })
      ]
    }),
    step('responder', 'response', {
      status: 200,
      body: '{{steps.recorrer.output}}',
      format: 'json'
    })
  ]

  it('acepta un bucle con variables personalizadas', () => {
    const result = validateFlow(base)
    expect(result.issues).toEqual([])
    expect(result.ok).toBe(true)
  })

  it('rechaza variables de loop no definidas o usadas fuera de un bucle', () => {
    const wrongVar = [
      step('recorrer', 'loop', {
        items: [1],
        steps: [step('armar', 'transform.set', { map: { v: '{{loop.otra}}' } })]
      }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    const wrongResult = validateFlow(wrongVar)
    expect(wrongResult.ok).toBe(false)
    expect(wrongResult.issues.some((issue) => issue.code === 'unknown_loop_var')).toBe(true)

    const outside = [
      step('armar', 'transform.set', { map: { v: '{{loop.item}}' } }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    const outsideResult = validateFlow(outside)
    expect(outsideResult.ok).toBe(false)
    expect(outsideResult.issues.some((issue) => issue.code === 'unknown_loop_var')).toBe(true)
  })

  it('detecta ids duplicados dentro del cuerpo del bucle y bucles anidados', () => {
    const duplicated = [
      step('recorrer', 'loop', {
        items: [1],
        steps: [
          step('eco', 'transform.set', { map: { v: '{{loop.item}}' } }),
          step('eco', 'transform.set', { map: { v: '{{loop.index}}' } })
        ]
      }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    expect(
      validateFlow(duplicated).issues.some((issue) => issue.code === 'duplicate_step_id')
    ).toBe(true)

    const nested = [
      step('exterior', 'loop', {
        items: '{{request.body.grupos}}',
        itemName: 'grupo',
        steps: [
          step('interior', 'loop', {
            items: '{{loop.grupo.items}}',
            itemName: 'valor',
            steps: [step('fila', 'transform.set', { map: { v: '{{loop.valor}}' } })]
          })
        ]
      }),
      step('responder', 'response', { status: 200, body: null, format: 'json' })
    ]
    expect(validateFlow(nested).ok).toBe(true)
  })
})
