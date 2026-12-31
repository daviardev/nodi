import type { FlowStep } from './types'

export interface FlowCanvasNode {
  id: string
  step: FlowStep
  depth: number
  branch: string | null
  x: number
  y: number
  width: number
  height: number
}

export interface FlowCanvasEdge {
  from: string
  to: string
  label?: string
}

export interface FlowCanvasLayout {
  nodes: FlowCanvasNode[]
  edges: FlowCanvasEdge[]
  width: number
  height: number
}

export const CANVAS_NODE_WIDTH = 220
export const CANVAS_NODE_HEIGHT = 84
const GAP_X = 70
const GAP_Y = 88

function branchSteps(step: FlowStep, key: 'then' | 'else' | 'steps'): FlowStep[] {
  const value = step.config[key]
  return Array.isArray(value) ? (value as FlowStep[]) : []
}

/**
 * Calcula la disposición automática del canvas libre. Respeta `position`
 * cuando el usuario ya ha movido una tarjeta.
 */
export function layoutFlowCanvas(steps: FlowStep[]): FlowCanvasLayout {
  const nodes: FlowCanvasNode[] = []
  const edges: FlowCanvasEdge[] = []
  const auto = new Map<string, { x: number; y: number }>()
  let maxX = 0
  let maxY = 0

  const place = (
    list: FlowStep[],
    startX: number,
    startY: number,
    depth: number,
    branch: string | null
  ): void => {
    list.forEach((step, index) => {
      const x = startX + index * (CANVAS_NODE_WIDTH + GAP_X)
      const y = startY
      auto.set(step.id, { x, y })
      maxX = Math.max(maxX, x + CANVAS_NODE_WIDTH)
      maxY = Math.max(maxY, y + CANVAS_NODE_HEIGHT)
      if (index > 0) {
        const previous = list[index - 1]
        if (previous) edges.push({ from: previous.id, to: step.id })
      }
      if (index === 0 && branch && depth > 0) {
        // La arista desde el padre se añade en el recorrido del padre.
      }
    })
    list.forEach((step, index) => {
      const nodeX = startX + index * (CANVAS_NODE_WIDTH + GAP_X)
      const nodeY = startY
      const childY = nodeY + CANVAS_NODE_HEIGHT + GAP_Y
      if (step.type === 'condition') {
        const thenList = branchSteps(step, 'then')
        const elseList = branchSteps(step, 'else')
        if (thenList.length > 0) {
          const first = thenList[0]
          if (first) edges.push({ from: step.id, to: first.id, label: 'then' })
          place(thenList, nodeX, childY, depth + 1, 'then')
        }
        if (elseList.length > 0) {
          const first = elseList[0]
          if (first) edges.push({ from: step.id, to: first.id, label: 'else' })
          const thenWidth = thenList.length * (CANVAS_NODE_WIDTH + GAP_X)
          place(elseList, nodeX + Math.max(0, thenWidth), childY + 28, depth + 1, 'else')
        }
      }
      if (step.type === 'loop') {
        const body = branchSteps(step, 'steps')
        if (body.length > 0) {
          const first = body[0]
          if (first) edges.push({ from: step.id, to: first.id, label: 'loop' })
          place(body, nodeX, childY, depth + 1, 'loop')
        }
      }
    })
  }

  place(steps, 40, 40, 0, null)

  const collect = (list: FlowStep[], depth: number, branch: string | null): void => {
    for (const step of list) {
      const position = step.position ?? auto.get(step.id) ?? { x: 40, y: 40 }
      nodes.push({
        id: step.id,
        step,
        depth,
        branch,
        x: position.x,
        y: position.y,
        width: CANVAS_NODE_WIDTH,
        height: CANVAS_NODE_HEIGHT
      })
      maxX = Math.max(maxX, position.x + CANVAS_NODE_WIDTH)
      maxY = Math.max(maxY, position.y + CANVAS_NODE_HEIGHT)
      if (step.type === 'condition') {
        collect(branchSteps(step, 'then'), depth + 1, 'then')
        collect(branchSteps(step, 'else'), depth + 1, 'else')
      }
      if (step.type === 'loop') collect(branchSteps(step, 'steps'), depth + 1, 'loop')
    }
  }
  collect(steps, 0, null)

  return {
    nodes,
    edges,
    width: Math.max(880, maxX + 80),
    height: Math.max(520, maxY + 80)
  }
}

/** Aplica una actualización a un paso en cualquier nivel del árbol de flujo. */
export function updateFlowStep(
  steps: FlowStep[],
  stepId: string,
  update: (step: FlowStep) => FlowStep
): FlowStep[] {
  return steps.map((step) => {
    if (step.id === stepId) return update(step)
    if (step.type === 'condition') {
      const thenSteps = branchSteps(step, 'then')
      const elseSteps = branchSteps(step, 'else')
      const nextThen = updateFlowStep(thenSteps, stepId, update)
      const nextElse = updateFlowStep(elseSteps, stepId, update)
      if (nextThen !== thenSteps || nextElse !== elseSteps) {
        return { ...step, config: { ...step.config, then: nextThen, else: nextElse } }
      }
    }
    if (step.type === 'loop') {
      const loopSteps = branchSteps(step, 'steps')
      const nextLoop = updateFlowStep(loopSteps, stepId, update)
      if (nextLoop !== loopSteps) {
        return { ...step, config: { ...step.config, steps: nextLoop } }
      }
    }
    return step
  })
}

/** Elimina un paso de cualquier nivel del árbol de flujo. */
export function removeFlowStep(steps: FlowStep[], stepId: string): FlowStep[] {
  const result: FlowStep[] = []
  for (const step of steps) {
    if (step.id === stepId) continue
    if (step.type === 'condition') {
      const thenSteps = branchSteps(step, 'then')
      const elseSteps = branchSteps(step, 'else')
      const nextThen = removeFlowStep(thenSteps, stepId)
      const nextElse = removeFlowStep(elseSteps, stepId)
      if (nextThen !== thenSteps || nextElse !== elseSteps) {
        result.push({ ...step, config: { ...step.config, then: nextThen, else: nextElse } })
        continue
      }
    }
    if (step.type === 'loop') {
      const loopSteps = branchSteps(step, 'steps')
      const nextLoop = removeFlowStep(loopSteps, stepId)
      if (nextLoop !== loopSteps) {
        result.push({ ...step, config: { ...step.config, steps: nextLoop } })
        continue
      }
    }
    result.push(step)
  }
  return result.length === steps.length && result.every((step, index) => step === steps[index])
    ? steps
    : result
}

/** Busca un paso por id en cualquier nivel. */
export function findFlowStep(steps: FlowStep[], stepId: string): FlowStep | null {
  for (const step of steps) {
    if (step.id === stepId) return step
    if (step.type === 'condition') {
      const found =
        findFlowStep(branchSteps(step, 'then'), stepId) ??
        findFlowStep(branchSteps(step, 'else'), stepId)
      if (found) return found
    }
    if (step.type === 'loop') {
      const found = findFlowStep(branchSteps(step, 'steps'), stepId)
      if (found) return found
    }
  }
  return null
}
