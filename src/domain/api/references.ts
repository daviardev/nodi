import type { FlowStep } from '@/domain/flows/types'

export interface NodeReference {
  apiId: string
  apiName: string
  endpointId: string
  endpointName: string
  method: string
  path: string
}

interface ApiLike {
  id: string
  name: string
  endpoints: Array<{
    id: string
    name: string
    method: string
    path: string
    steps: FlowStep[]
  }>
}

/** Devuelve todos los ids de nodo referenciados por pasos `data.*` (incluye anidados). */
export function collectNodeIdsFromSteps(steps: readonly FlowStep[] | undefined): string[] {
  const ids = new Set<string>()
  const visit = (list: readonly FlowStep[] | undefined): void => {
    if (!list) return
    for (const step of list) {
      const nodeId = step.config.nodeId
      if (typeof nodeId === 'string' && nodeId.trim().length > 0) ids.add(nodeId)
      if (step.type === 'condition') {
        visit(step.config.then as FlowStep[] | undefined)
        visit(step.config.else as FlowStep[] | undefined)
      }
      if (step.type === 'loop') visit(step.config.steps as FlowStep[] | undefined)
    }
  }
  visit(steps)
  return Array.from(ids)
}

/** Busca endpoints de APIs locales cuyos pasos usan un nodo concreto. */
export function findNodeReferences(nodeId: string, apis: readonly ApiLike[]): NodeReference[] {
  const references: NodeReference[] = []
  for (const api of apis) {
    for (const endpoint of api.endpoints) {
      if (collectNodeIdsFromSteps(endpoint.steps).includes(nodeId)) {
        references.push({
          apiId: api.id,
          apiName: api.name,
          endpointId: endpoint.id,
          endpointName: endpoint.name,
          method: endpoint.method,
          path: endpoint.path
        })
      }
    }
  }
  return references
}

/** Reescribe los nodeId de todos los pasos (incluidas ramas) según un mapa de ids. */
export function remapNodeIdsInSteps(
  steps: readonly FlowStep[],
  nodeMap: ReadonlyMap<string, string>
): FlowStep[] {
  return steps.map((step) => {
    const config: Record<string, unknown> = { ...step.config }
    if (typeof config.nodeId === 'string' && nodeMap.has(config.nodeId)) {
      config.nodeId = nodeMap.get(config.nodeId)
    }
    if (step.type === 'condition') {
      if (Array.isArray(config.then)) {
        config.then = remapNodeIdsInSteps(config.then as FlowStep[], nodeMap)
      }
      if (Array.isArray(config.else)) {
        config.else = remapNodeIdsInSteps(config.else as FlowStep[], nodeMap)
      }
    }
    if (step.type === 'loop' && Array.isArray(config.steps)) {
      config.steps = remapNodeIdsInSteps(config.steps as FlowStep[], nodeMap)
    }
    return { ...step, config }
  })
}
