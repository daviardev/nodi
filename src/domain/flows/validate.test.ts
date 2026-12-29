import { describe, expect, it } from 'vitest'
import type { FlowStep } from './types'
import { countFlowSteps, flattenFlowSteps, validateFlow } from './validate'

function step(
  id: string,
  type: FlowStep['type'],
  config: Record<string, unknown>,
  extra: Partial<FlowStep> = {}
): FlowStep {
  return { id, name: id, type, config, ...extra }
}

function validFlow(): FlowStep[] {
  return [
    step('leer', 'data.read', { nodeId: 'n1' }),
    step('armar', 'transform.set', { map: { items: '{{steps.leer.output}}' } }),
    step('resp', 'response', {
      status: 200,
      body: { data: '{{steps.armar.output.items}}' },
      format: 'json'
    })
  ]
}

describe('validateFlow', () => {
  it('acepta un flujo válido con referencias a pasos existentes', () => {
    expect(validateFlow(validFlow())).toEqual({ ok: true, issues: [] })
  })

  it('exige al menos un paso y al menos un response', () => {
    const empty = validateFlow([])
    expect(empty.ok).toBe(false)
    expect(empty.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['empty_flow', 'missing_response'])
    )

    const noResponse = validateFlow([step('leer', 'data.read', { nodeId: 'n1' })])
    expect(noResponse.ok).toBe(false)
    expect(noResponse.issues.some((issue) => issue.code === 'missing_response')).toBe(true)
  })

  it('detecta ids duplicados, configuraciones y tipos inválidos', () => {
    const duplicated = validateFlow([
      step('a', 'data.read', { nodeId: 'n1' }),
      step('a', 'data.read', { nodeId: 'n1' }),
      step('resp', 'response', { status: 200, body: 'ok', format: 'text' })
    ])
    expect(duplicated.issues.some((issue) => issue.code === 'duplicate_step_id')).toBe(true)

    const invalidConfig = validateFlow([
      step('http', 'http.request', { method: 'GET' }),
      step('resp', 'response', { status: 200, body: 'ok', format: 'text' })
    ])
    expect(invalidConfig.ok).toBe(false)
    expect(invalidConfig.issues[0]).toMatchObject({ code: 'invalid_config', stepId: 'http' })

    const badType = validateFlow([
      step('x', 'otro' as FlowStep['type'], {}),
      step('resp', 'response', { status: 200, body: 'ok', format: 'text' })
    ])
    expect(badType.ok).toBe(false)
    expect(badType.issues.some((issue) => issue.code === 'invalid_step')).toBe(true)
  })

  it('rechaza referencias a pasos inexistentes y ámbitos desconocidos', () => {
    const missingRef = validateFlow([
      step('leer', 'data.read', { nodeId: 'n1' }),
      step('resp', 'response', {
        status: 200,
        body: '{{steps.noExiste.output}}',
        format: 'json'
      })
    ])
    expect(missingRef.ok).toBe(false)
    expect(missingRef.issues[0]).toMatchObject({
      code: 'unknown_step_reference',
      stepId: 'resp'
    })

    const badScope = validateFlow([
      step('resp', 'response', { status: 200, body: '{{env.SECRET}}', format: 'json' })
    ])
    expect(badScope.issues.some((issue) => issue.code === 'unknown_scope')).toBe(true)

    const badExpression = validateFlow([
      step('resp', 'response', { status: 200, body: '{{steps..x}}', format: 'json' })
    ])
    expect(badExpression.issues.some((issue) => issue.code === 'invalid_expression')).toBe(true)
  })

  it('valida ramas anidadas de condition y encuentra sus referencias', () => {
    const nested: FlowStep[] = [
      step('cond', 'condition', {
        left: '{{request.query.tipo}}',
        op: 'eq',
        right: 'vip',
        then: [
          step('thenRead', 'data.read', { nodeId: 'n1' }),
          step('thenResp', 'response', {
            status: 200,
            body: '{{steps.thenRead.output}}',
            format: 'json'
          })
        ],
        else: [step('elseResp', 'response', { status: 404, body: { error: 'no' }, format: 'json' })]
      })
    ]
    expect(validateFlow(nested).ok).toBe(true)
    expect(countFlowSteps(nested)).toBe(4)
    expect(flattenFlowSteps(nested).map((item) => item.id)).toEqual([
      'cond',
      'thenRead',
      'thenResp',
      'elseResp'
    ])

    const brokenNested: FlowStep[] = [
      step('cond', 'condition', {
        left: 1,
        op: 'eq',
        right: 1,
        then: [step('mal', 'transform.sort', { array: '{{x}}', dir: 'asc' })]
      })
    ]
    const result = validateFlow(brokenNested)
    expect(result.ok).toBe(false)
    expect(
      result.issues.some((issue) => issue.code === 'invalid_config' && issue.stepId === 'mal')
    ).toBe(true)
  })

  it('aplica el límite máximo de pasos', () => {
    const many: FlowStep[] = Array.from({ length: 51 }, (_, index) =>
      step(
        `s${index}`,
        index === 50 ? 'response' : 'data.read',
        index === 50 ? { status: 200, body: null, format: 'json' } : { nodeId: 'n1' }
      )
    )
    const result = validateFlow(many)
    expect(result.issues.some((issue) => issue.code === 'steps_limit')).toBe(true)
  })
})
