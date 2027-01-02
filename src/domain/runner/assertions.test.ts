import { describe, expect, it } from 'vitest'
import { evaluateAssertions, extractVariables, itemPassed } from './assertions'
import type { RequestAssertion, RequestExtract, RunnerResponse } from './types'

const response: RunnerResponse = {
  status: 201,
  bodyText: JSON.stringify({ data: { id: 7, token: 'abc', items: [{ name: 'Uno' }] } }),
  headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-1' },
  durationMs: 12
}

function assertion(partial: Partial<RequestAssertion>): RequestAssertion {
  return { id: 'a', kind: 'status', enabled: true, ...partial }
}

describe('runner: aserciones y extracción', () => {
  it('evalúa estado, contiene, jsonPath y cabecera', () => {
    const results = evaluateAssertions(
      [
        assertion({ kind: 'status', value: '201' }),
        assertion({ kind: 'status', value: '200' }),
        assertion({ kind: 'contains', value: 'abc' }),
        assertion({ kind: 'contains', value: 'no-existe' }),
        assertion({ kind: 'jsonPath', target: 'data.id', value: '7' }),
        assertion({ kind: 'jsonPath', target: 'data.missing', value: 'x' }),
        assertion({ kind: 'header', target: 'X-Request-Id', value: 'req-1' }),
        assertion({ kind: 'header', target: 'x-missing', value: '' }),
        { ...assertion({ kind: 'status', value: '500' }), enabled: false }
      ],
      response
    )
    expect(results.map((result) => result.passed)).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false
    ])
    expect(results[4]?.detail).toContain('data.id = 7')
  })

  it('marca fallos con respuesta no JSON y valida itemPassed', () => {
    const plain: RunnerResponse = { ...response, bodyText: 'hola' }
    const result = evaluateAssertions(
      [assertion({ kind: 'jsonPath', target: 'data.id', value: '7' })],
      plain
    )
    expect(result[0]?.passed).toBe(false)
    expect(itemPassed(true, result)).toBe(false)
    expect(itemPassed(false, [])).toBe(false)
    expect(itemPassed(true, [])).toBe(true)
  })

  it('extrae variables de rutas JSON activas', () => {
    const extracts: RequestExtract[] = [
      { id: '1', name: 'token', path: 'data.token', enabled: true },
      { id: '2', name: 'id', path: 'data.id', enabled: true },
      { id: '3', name: 'primero', path: 'data.items[0].name', enabled: true },
      { id: '4', name: 'nada', path: 'data.no', enabled: true },
      { id: '5', name: 'apagado', path: 'data.id', enabled: false }
    ]
    expect(extractVariables(extracts, response)).toEqual({
      token: 'abc',
      id: '7',
      primero: 'Uno'
    })
    expect(extractVariables(extracts, { ...response, bodyText: 'no-json' })).toEqual({})
    expect(extractVariables(undefined, response)).toEqual({})
  })
})
