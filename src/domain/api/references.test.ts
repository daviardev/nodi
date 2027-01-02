import { describe, expect, it } from 'vitest'
import type { FlowStep } from '@/domain/flows/types'
import { collectNodeIdsFromSteps, findNodeReferences, remapNodeIdsInSteps } from './references'

const steps: FlowStep[] = [
  { id: 'read', type: 'data.read', name: 'Leer', config: { nodeId: 'pedidos' } },
  {
    id: 'cond',
    type: 'condition',
    name: 'Si existe',
    config: {
      left: '{{steps.read.output}}',
      op: 'exists',
      then: [
        { id: 'update', type: 'data.update', name: 'Actualizar', config: { nodeId: 'clientes' } }
      ],
      else: [
        {
          id: 'loop',
          type: 'loop',
          name: 'Bucle',
          config: {
            items: '{{steps.read.output}}',
            steps: [
              { id: 'inner', type: 'data.create', name: 'Crear', config: { nodeId: 'pedidos' } }
            ]
          }
        }
      ]
    }
  }
]

describe('referencias de nodos en APIs', () => {
  it('recoge ids únicos de pasos, ramas y bucles', () => {
    expect(collectNodeIdsFromSteps(steps).sort()).toEqual(['clientes', 'pedidos'])
    expect(collectNodeIdsFromSteps([])).toEqual([])
  })

  it('encuentra endpoints que usan un nodo', () => {
    const apis = [
      {
        id: 'api1',
        name: 'Pedidos',
        endpoints: [
          { id: 'e1', name: 'Listar', method: 'GET', path: '/pedidos', steps },
          {
            id: 'e2',
            name: 'Salud',
            method: 'GET',
            path: '/salud',
            steps: [
              { id: 'r', type: 'response', name: 'OK', config: { status: 200 } }
            ] as FlowStep[]
          }
        ]
      }
    ]
    const references = findNodeReferences('clientes', apis)
    expect(references).toEqual([
      {
        apiId: 'api1',
        apiName: 'Pedidos',
        endpointId: 'e1',
        endpointName: 'Listar',
        method: 'GET',
        path: '/pedidos'
      }
    ])
    expect(findNodeReferences('pedidos', apis)).toHaveLength(1)
    expect(findNodeReferences('no-existe', apis)).toEqual([])
  })
})

describe('remapeo de nodeId en pasos', () => {
  it('reecribe referencias en pasos, ramas y bucles', () => {
    const map = new Map([
      ['pedidos', 'nuevo-pedidos'],
      ['clientes', 'nuevo-clientes']
    ])
    const remapped = remapNodeIdsInSteps(steps, map)
    expect(collectNodeIdsFromSteps(remapped).sort()).toEqual(['nuevo-clientes', 'nuevo-pedidos'])
    expect(steps[0]?.config.nodeId).toBe('pedidos')
  })
})
