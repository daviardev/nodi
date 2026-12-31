import { describe, expect, it } from 'vitest'
import type { FlowStep } from './types'
import { findFlowStep, layoutFlowCanvas, removeFlowStep, updateFlowStep } from './canvas-layout'

const steps: FlowStep[] = [
  { id: 'leer', type: 'data.read', name: 'Leer', config: { nodeId: 'p' } },
  {
    id: 'check',
    type: 'condition',
    name: '¿Existe?',
    config: {
      left: '{{steps.leer.output}}',
      op: 'empty',
      then: [{ id: 'no', type: 'response', name: '404', config: { status: 404 } }],
      else: [{ id: 'si', type: 'response', name: '200', config: { status: 200 } }]
    }
  }
]

describe('canvas libre de flujos', () => {
  it('calcula nodos, aristas y ramas con posiciones automáticas', () => {
    const layout = layoutFlowCanvas(steps)
    expect(layout.nodes.map((node) => node.id)).toEqual(['leer', 'check', 'no', 'si'])
    expect(layout.edges).toEqual(
      expect.arrayContaining([
        { from: 'leer', to: 'check' },
        { from: 'check', to: 'no', label: 'then' },
        { from: 'check', to: 'si', label: 'else' }
      ])
    )
    const check = layout.nodes.find((node) => node.id === 'check')
    const no = layout.nodes.find((node) => node.id === 'no')
    const si = layout.nodes.find((node) => node.id === 'si')
    expect(no?.y).toBeGreaterThan(check?.y ?? 0)
    expect(si?.x).toBeGreaterThan(no?.x ?? 0)
    expect(layout.width).toBeGreaterThanOrEqual(880)
    expect(layout.height).toBeGreaterThanOrEqual(520)
  })

  it('respeta la posición manual guardada en position', () => {
    const moved: FlowStep[] = [{ ...steps[0]!, position: { x: 900, y: 222 } }, steps[1]!]
    const layout = layoutFlowCanvas(moved)
    const node = layout.nodes.find((item) => item.id === 'leer')
    expect(node).toMatchObject({ x: 900, y: 222 })
    expect(layout.width).toBe(900 + 220 + 80)
  })

  it('actualiza, busca y elimina pasos anidados sin mutar la entrada', () => {
    const updated = updateFlowStep(steps, 'no', (step) => ({ ...step, name: 'No existe' }))
    expect(findFlowStep(updated, 'no')?.name).toBe('No existe')
    expect(findFlowStep(updated, 'si')?.name).toBe('200')
    expect(steps[1]?.config.then).not.toBe(updated[1]?.config.then)
    const removed = removeFlowStep(steps, 'si')
    expect(findFlowStep(removed, 'si')).toBeNull()
    expect(findFlowStep(removed, 'no')).not.toBeNull()
    expect(removeFlowStep(steps, 'inexistente')).toBe(steps)
    expect(updateFlowStep(steps, 'inexistente', (step) => step)).toEqual(steps)
    const positioned = updateFlowStep(steps, 'leer', (step) => ({
      ...step,
      position: { x: 120, y: 140 }
    }))
    expect(findFlowStep(positioned, 'leer')?.position).toEqual({ x: 120, y: 140 })
  })

  it('recorre bucles anidados', () => {
    const loop: FlowStep[] = [
      {
        id: 'loop',
        type: 'loop',
        name: 'Bucle',
        config: { items: '[]', steps: [{ id: 'inner', type: 'response', name: 'R', config: {} }] }
      }
    ]
    expect(layoutFlowCanvas(loop).edges).toEqual([{ from: 'loop', to: 'inner', label: 'loop' }])
    expect(
      updateFlowStep(loop, 'inner', (step) => ({ ...step, name: 'X' }))[0]?.config.steps
    ).toEqual([expect.objectContaining({ name: 'X' })])
    expect(removeFlowStep(loop, 'inner')[0]?.config.steps).toEqual([])
  })
})
