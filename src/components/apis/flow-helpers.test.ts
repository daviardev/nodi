import { describe, expect, it } from 'vitest'
import { flattenFlowSteps, validateFlow } from '@/domain/flows/validate'
import type { FlowStep } from '@/domain/flows/types'
import { createTemplateSteps, FLOW_TEMPLATES, nextStepId } from './flow-helpers'

describe('plantillas de flujo', () => {
  it('genera pasos con ids únicos y referencias coherentes para cada plantilla', () => {
    const existing: FlowStep[] = [
      { id: 'responder', name: 'Responder', type: 'response', config: { status: 200 } }
    ]
    for (const template of FLOW_TEMPLATES) {
      const steps = createTemplateSteps(template.id, existing)
      expect(flattenFlowSteps(steps).length, template.id).toBeGreaterThanOrEqual(2)
      const all = [...steps, ...existing]
      const ids = flattenFlowSteps(all).map((step) => step.id)
      expect(new Set(ids).size, template.id).toBe(ids.length)
      const validation = validateFlow(all)
      // Las plantillas no rellenan nodos/URLs, pero sí deben ser estructuralmente válidas
      // salvo referencias a nodos vacíos que valida el usuario en la UI.
      expect(validation.issues.some((issue) => issue.code === 'duplicate_step_id')).toBe(false)
    }
  })

  it('la plantilla de bucle incluye un cuerpo transform.set con variables loop.*', () => {
    const steps = createTemplateSteps('loopSet', [])
    const loop = steps.find((step) => step.type === 'loop')
    expect(loop).toBeDefined()
    const body = (loop?.config.steps as FlowStep[]) ?? []
    expect(body).toHaveLength(1)
    expect(body[0]?.type).toBe('transform.set')
    expect(body[0]?.config.map).toMatchObject({ item: '{{loop.item}}', indice: '{{loop.index}}' })
  })

  it('la plantilla de condición crea ramas then y else con ids propios', () => {
    const steps = createTemplateSteps('conditionBranches', [])
    const condition = steps.find((step) => step.type === 'condition')
    expect(condition).toBeDefined()
    const thenSteps = condition?.config.then as FlowStep[]
    const elseSteps = condition?.config.else as FlowStep[]
    expect(thenSteps).toHaveLength(1)
    expect(elseSteps).toHaveLength(1)
    expect(thenSteps[0]?.id).not.toBe(elseSteps[0]?.id)
    expect(thenSteps[0]?.id).not.toBe(condition?.id)
  })

  it('la plantilla de agregación crea lectura, agregado y transformación', () => {
    const steps = createTemplateSteps('aggregateSet', [])
    expect(steps.map((step) => step.type)).toEqual(['data.read', 'data.aggregate', 'transform.set'])
    expect(steps[1]?.config).toMatchObject({ op: 'sum', field: 'total' })
    expect(steps[2]?.config).toMatchObject({ map: { total: '{{steps.agregar.output}}' } })
  })

  it('nextStepId evita colisiones con ids existentes', () => {
    const used: FlowStep[] = [
      { id: 'leer', name: 'Leer', type: 'data.read', config: { nodeId: 'x' } },
      { id: 'leer_2', name: 'Leer', type: 'data.read', config: { nodeId: 'x' } }
    ]
    expect(nextStepId('data.read', used)).toBe('leer_3')
  })
})
