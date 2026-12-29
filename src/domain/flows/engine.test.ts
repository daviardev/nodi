import { describe, expect, it, vi } from 'vitest'
import { MemoryDataStore } from '@/runtime/data-store'
import { FLOW_ERROR_CODES } from './errors'
import { runFlow } from './engine'
import { DEFAULT_RUN_LIMITS } from './limits'
import type { FlowStep, RunContext, RunRequest } from './types'

function makeRequest(overrides: Partial<RunRequest> = {}): RunRequest {
  return {
    method: 'GET',
    path: '/pedidos',
    params: {},
    query: {},
    headers: {},
    body: undefined,
    ...overrides
  }
}

function makeContext(overrides: Partial<RunContext> = {}): RunContext {
  let idCounter = 0
  return {
    request: makeRequest(),
    steps: {},
    data: new MemoryDataStore(
      {
        pedidos: [
          { id: 1, cliente: 'Ana', total: 50, estado: 'pagado' },
          { id: 2, cliente: 'Luis', total: 10, estado: 'pendiente' },
          { id: 3, cliente: 'Marta', total: 80, estado: 'pagado' }
        ],
        config: { moneda: 'EUR', activa: true }
      },
      { newId: () => `nuevo-${++idCounter}` }
    ),
    secrets: { token: 's3cr3t' },
    fetch: vi.fn() as unknown as typeof fetch,
    now: () => new Date('2026-12-29T12:00:00.000Z'),
    newId: () => `id-${++idCounter}`,
    limits: DEFAULT_RUN_LIMITS,
    ...overrides
  }
}

function step(
  id: string,
  type: FlowStep['type'],
  config: Record<string, unknown>,
  extra: Partial<FlowStep> = {}
): FlowStep {
  return { id, name: id, type, config, ...extra }
}

describe('runFlow: CRUD sobre nodos y expresiones', () => {
  it('data.read + response devuelve el arreglo con expresión tipada', async () => {
    const ctx = makeContext()
    const result = await runFlow(
      [
        step('listar', 'data.read', { nodeId: 'pedidos' }),
        step('resp', 'response', {
          status: 200,
          body: '{{steps.listar.output}}',
          format: 'json'
        })
      ],
      ctx
    )
    expect(result.status).toBe(200)
    expect(result.format).toBe('json')
    expect(result.body).toEqual([
      { id: 1, cliente: 'Ana', total: 50, estado: 'pagado' },
      { id: 2, cliente: 'Luis', total: 10, estado: 'pendiente' },
      { id: 3, cliente: 'Marta', total: 80, estado: 'pagado' }
    ])
    expect(result.trace.map((entry) => entry.stepId)).toEqual(['listar', 'resp'])
    expect(result.trace.every((entry) => entry.ok)).toBe(true)
    expect(ctx.steps.listar?.ok).toBe(true)
  })

  it('data.create asigna id con newId y usa request.body en record', async () => {
    const ctx = makeContext({
      request: makeRequest({ method: 'POST', body: { cliente: 'Eva', total: 25 } })
    })
    const result = await runFlow(
      [
        step('crear', 'data.create', {
          nodeId: 'pedidos',
          record: {
            cliente: '{{request.body.cliente}}',
            total: '{{request.body.total}}',
            estado: 'nuevo'
          }
        }),
        step('resp', 'response', { status: 201, body: '{{steps.crear.output}}', format: 'json' })
      ],
      ctx
    )
    expect(result.status).toBe(201)
    expect(result.body).toEqual({ cliente: 'Eva', total: 25, estado: 'nuevo', id: 'nuevo-1' })
    const list = await ctx.data.read({ nodeId: 'pedidos' })
    expect(Array.isArray(list) && list).toHaveLength(4)
  })

  it('data.update con continueOnError + condition responde 404 o 200', async () => {
    const flow: FlowStep[] = [
      step(
        'actualizar',
        'data.update',
        {
          nodeId: 'pedidos',
          id: '{{request.params.id}}',
          patch: { estado: '{{request.body.estado}}' }
        },
        { continueOnError: true }
      ),
      step('cond', 'condition', {
        left: '{{steps.actualizar.ok}}',
        op: 'eq',
        right: false,
        then: [
          step('noEncontrado', 'response', {
            status: 404,
            body: { error: { code: 'not_found', message: 'Pedido no encontrado' } },
            format: 'json'
          })
        ],
        else: [
          step('ok', 'response', {
            status: 200,
            body: '{{steps.actualizar.output}}',
            format: 'json'
          })
        ]
      })
    ]

    const foundCtx = makeContext({
      request: makeRequest({ method: 'PUT', params: { id: '2' }, body: { estado: 'pagado' } })
    })
    const found = await runFlow(flow, foundCtx)
    expect(found.status).toBe(200)
    expect(found.body).toEqual({ id: 2, cliente: 'Luis', total: 10, estado: 'pagado' })

    const missingCtx = makeContext({
      request: makeRequest({ method: 'PUT', params: { id: '99' }, body: { estado: 'pagado' } })
    })
    const missing = await runFlow(flow, missingCtx)
    expect(missing.status).toBe(404)
    expect(missing.body).toMatchObject({ error: { code: 'not_found' } })
    expect(missing.trace.find((entry) => entry.stepId === 'actualizar')?.ok).toBe(false)
  })

  it('data.delete devuelve 204 con el resultado o 404 si no existe', async () => {
    const ctx = makeContext({ request: makeRequest({ method: 'DELETE', params: { id: '1' } }) })
    const result = await runFlow(
      [
        step('borrar', 'data.delete', { nodeId: 'pedidos', id: '{{request.params.id}}' }),
        step('resp', 'response', {
          status: 204,
          body: '{{steps.borrar.output}}',
          format: 'json'
        })
      ],
      ctx
    )
    expect(result.status).toBe(204)
    expect(result.body).toEqual({ deleted: true, id: 1 })
    expect((await ctx.data.read({ nodeId: 'pedidos' })) as unknown[]).toHaveLength(2)
  })
})

describe('runFlow: transformaciones', () => {
  it('filtra, ordena y construye objetos con transform.*', async () => {
    const ctx = makeContext({
      request: makeRequest({ query: { minimo: '20' } })
    })
    const result = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('filtrar', 'transform.filter', {
          array: '{{steps.leer.output}}',
          field: 'estado',
          op: 'eq',
          value: 'pagado'
        }),
        step('ordenar', 'transform.sort', {
          array: '{{steps.filtrar.output}}',
          field: 'total',
          dir: 'desc'
        }),
        step('armar', 'transform.set', {
          map: {
            total: '{{steps.ordenar.output.length}}',
            primero: '{{steps.ordenar.output[0].cliente}}',
            moneda: '{{steps.leer.output[0].estado}}',
            constante: 3
          }
        }),
        step('resp', 'response', { status: 200, body: '{{steps.armar.output}}', format: 'json' })
      ],
      ctx
    )
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ total: 2, primero: 'Marta', moneda: 'pagado', constante: 3 })
  })

  it('aplica operadores de filter y sort ascendente', async () => {
    const ctx = makeContext()
    const result = await runFlow(
      [
        step('leer', 'data.read', {
          nodeId: 'pedidos',
          filter: { field: 'total', op: 'gte', value: 20 }
        }),
        step('ordenar', 'transform.sort', {
          array: '{{steps.leer.output}}',
          field: 'total',
          dir: 'asc'
        }),
        step('resp', 'response', {
          status: 200,
          body: { ids: ['{{steps.ordenar.output[0].id}}', '{{steps.ordenar.output[1].id}}'] },
          format: 'json'
        })
      ],
      ctx
    )
    expect(result.body).toEqual({ ids: [1, 3] })
  })

  it('transform.filter/sort fallan con invalid_array si no reciben arreglo', async () => {
    const ctx = makeContext()
    const result = await runFlow(
      [
        step('filtro', 'transform.filter', { array: { a: 1 }, op: 'exists' }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      ctx
    )
    expect(result.status).toBe(500)
    expect(result.body).toEqual({
      error: {
        code: FLOW_ERROR_CODES.invalidArray,
        message: 'transform.filter necesita un arreglo en array.'
      }
    })
  })
})

describe('runFlow: condition y fallback', () => {
  it('ejecuta la rama then/else y propaga su response', async () => {
    const flow: FlowStep[] = [
      step('check', 'condition', {
        left: '{{request.query.tipo}}',
        op: 'eq',
        right: 'vip',
        then: [step('thenResp', 'response', { status: 200, body: { vip: true }, format: 'json' })],
        else: [step('elseResp', 'response', { status: 200, body: { vip: false }, format: 'json' })]
      })
    ]
    const vip = await runFlow(
      flow,
      makeContext({ request: makeRequest({ query: { tipo: 'vip' } }) })
    )
    expect(vip.status).toBe(200)
    expect(vip.body).toEqual({ vip: true })
    expect(vip.trace.map((entry) => entry.stepId)).toEqual(['thenResp', 'check'])

    const normal = await runFlow(
      flow,
      makeContext({ request: makeRequest({ query: { tipo: 'normal' } }) })
    )
    expect(normal.body).toEqual({ vip: false })
  })

  it('devuelve fallback 200 con la última salida y aviso si no hay response', async () => {
    const ctx = makeContext()
    const result = await runFlow([step('leer', 'data.read', { nodeId: 'config' })], ctx)
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ ok: true, data: { moneda: 'EUR', activa: true } })
    expect(result.logs.some((line) => line.includes('sin paso response'))).toBe(true)
  })

  it('resuelve expresiones inexistentes a null y las anota en la traza', async () => {
    const ctx = makeContext()
    const result = await runFlow(
      [
        step('armar', 'transform.set', {
          map: { existe: '{{secrets.token}}', falta: '{{steps.noExiste.output}}' }
        }),
        step('resp', 'response', { status: 200, body: '{{steps.armar.output}}', format: 'json' })
      ],
      ctx
    )
    expect(result.body).toEqual({ existe: 's3cr3t', falta: null })
    const entry = result.trace.find((item) => item.stepId === 'armar')
    expect(entry?.warnings?.length).toBe(1)
    expect(entry?.warnings?.[0]).toContain('noExiste')
  })

  it('propaga errores de pasos sin continueOnError y permite continuar con continueOnError', async () => {
    const ctx = makeContext()
    const failed = await runFlow(
      [
        step('filtro', 'transform.filter', { array: 'no-es-arreglo', op: 'exists' }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      ctx
    )
    expect(failed.status).toBe(500)

    const continued = await runFlow(
      [
        step(
          'filtro',
          'transform.filter',
          { array: 'no-es-arreglo', op: 'exists' },
          { continueOnError: true }
        ),
        step('resp', 'response', {
          status: 200,
          body: { ok: '{{steps.filtro.ok}}' },
          format: 'json'
        })
      ],
      makeContext()
    )
    expect(continued.status).toBe(200)
    expect(continued.body).toEqual({ ok: false })
  })
})

describe('runFlow: http.request y límites', () => {
  it('interpola URL, query, headers, body y parsea la respuesta JSON', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      return new Response(
        JSON.stringify({ ok: true, echo: JSON.parse(String(init?.body ?? '{}')) }),
        {
          status: 201,
          headers: { 'content-type': 'application/json', 'x-demo': '1' }
        }
      )
    })
    const ctx = makeContext({
      request: makeRequest({
        params: { id: '42' },
        query: { q: 'hola' },
        body: { cliente: 'Ana' }
      }),
      fetch: fetchMock as unknown as typeof fetch
    })
    const result = await runFlow(
      [
        step('http', 'http.request', {
          method: 'POST',
          url: 'https://api.dev/items/{{request.params.id}}',
          headers: {
            Authorization: 'Bearer {{secrets.token}}',
            'X-Falta': '{{secrets.noExiste}}'
          },
          query: { q: '{{request.query.q}}', n: 2 },
          body: { cliente: '{{request.body.cliente}}' }
        }),
        step('resp', 'response', {
          status: 200,
          body: '{{steps.http.output.body.echo}}',
          format: 'json'
        })
      ],
      ctx
    )

    expect(result.status).toBe(200)
    expect(result.body).toEqual({ cliente: 'Ana' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.dev/items/42?q=hola&n=2')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({
      Authorization: 'Bearer s3cr3t',
      'Content-Type': 'application/json'
    })
    expect(JSON.parse(String(init.body))).toEqual({ cliente: 'Ana' })
    const httpTrace = result.trace.find((entry) => entry.stepId === 'http')
    expect(httpTrace?.warnings?.[0]).toContain('noExiste')
    expect(ctx.steps.http).toMatchObject({
      ok: true,
      output: {
        status: 201,
        headers: { 'content-type': 'application/json', 'x-demo': '1' },
        body: { ok: true, echo: { cliente: 'Ana' } }
      }
    })
  })

  it('con failOnHttpError marca error en 4xx/5xx y sin flag devuelve el estado', async () => {
    const fetchMock = vi.fn(
      async () => new Response('error', { status: 503, statusText: 'Unavailable' })
    )
    const flow = (fail: boolean): FlowStep[] => [
      step('http', 'http.request', {
        method: 'GET',
        url: 'https://api.dev/x',
        failOnHttpError: fail
      }),
      step('resp', 'response', {
        status: 200,
        body: '{{steps.http.output.status}}',
        format: 'json'
      })
    ]
    const relaxed = await runFlow(
      flow(false),
      makeContext({ fetch: fetchMock as unknown as typeof fetch })
    )
    expect(relaxed.status).toBe(200)
    expect(relaxed.body).toBe(503)

    const strict = await runFlow(
      flow(true),
      makeContext({ fetch: fetchMock as unknown as typeof fetch })
    )
    expect(strict.status).toBe(500)
    expect(strict.body).toMatchObject({ error: { code: 'http_error' } })
  })

  it('limita las llamadas HTTP y los pasos ejecutados', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { status: 200 }))
    const twoHttp: FlowStep[] = [
      step('h1', 'http.request', { method: 'GET', url: 'https://api.dev/1' }),
      step('h2', 'http.request', { method: 'GET', url: 'https://api.dev/2' }),
      step('resp', 'response', { status: 200, body: null, format: 'json' })
    ]
    const httpLimited = await runFlow(
      twoHttp,
      makeContext({
        fetch: fetchMock as unknown as typeof fetch,
        limits: { ...DEFAULT_RUN_LIMITS, maxHttpCalls: 1 }
      })
    )
    expect(httpLimited.status).toBe(500)
    expect(httpLimited.body).toMatchObject({ error: { code: 'http_limit' } })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const stepLimited = await runFlow(
      [
        step('leer', 'data.read', { nodeId: 'pedidos' }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext({ limits: { ...DEFAULT_RUN_LIMITS, maxSteps: 1 } })
    )
    expect(stepLimited.status).toBe(500)
    expect(stepLimited.body).toMatchObject({ error: { code: 'steps_limit' } })
  })

  it('aplica timeout por petición HTTP (504 http_timeout)', async () => {
    const pendingFetch = vi.fn(
      () => new Promise<Response>(() => undefined)
    ) as unknown as typeof fetch
    const result = await runFlow(
      [
        step('h', 'http.request', { method: 'GET', url: 'https://api.dev/lento', timeoutMs: 5 }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext({
        fetch: pendingFetch,
        limits: { ...DEFAULT_RUN_LIMITS, httpTimeoutMs: 5 }
      })
    )
    expect(result.status).toBe(504)
    expect(result.body).toMatchObject({ error: { code: 'http_timeout' } })
  })

  it('aplica timeout total del flujo (504 timeout)', async () => {
    let clock = 0
    const fetchMock = vi.fn(async () => {
      clock += 20_000
      return new Response('ok', { status: 200 })
    })
    const result = await runFlow(
      [
        step('h', 'http.request', { method: 'GET', url: 'https://api.dev/x' }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext({
        fetch: fetchMock as unknown as typeof fetch,
        now: () => new Date(1_700_000_000_000 + clock),
        limits: { ...DEFAULT_RUN_LIMITS, totalTimeoutMs: 10_000 }
      })
    )
    expect(result.status).toBe(504)
    expect(result.body).toMatchObject({ error: { code: 'timeout' } })
    expect(result.trace).toHaveLength(1)
    expect(result.trace[0]?.ok).toBe(false)
  })

  it('reporta configuración inválida de un paso', async () => {
    const result = await runFlow(
      [
        step('h', 'http.request', { method: 'GET' }),
        step('resp', 'response', { status: 200, body: null, format: 'json' })
      ],
      makeContext()
    )
    expect(result.status).toBe(500)
    expect(result.body).toMatchObject({ error: { code: 'invalid_config' } })
  })

  it('acepta response con headers, formatos y status por defecto', async () => {
    const result = await runFlow(
      [
        step('resp', 'response', {
          status: 200,
          headers: { 'X-Total': '{{steps.noExiste.output}}', 'X-Ok': '1' },
          body: { hola: 'mundo' },
          format: 'toml'
        })
      ],
      makeContext()
    )
    expect(result.status).toBe(200)
    expect(result.format).toBe('toml')
    expect(result.headers).toEqual({ 'X-Ok': '1' })
    expect(result.trace[0]?.warnings?.length).toBe(1)
  })
})
