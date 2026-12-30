import { describe, expect, it } from 'vitest'
import {
  formatGraphPath,
  formatGraphValue,
  graphNodeId,
  layoutTreeGraph,
  nodePreview,
  valueType
} from './graph-layout'

const data = {
  nombre: 'Nodi',
  activo: true,
  version: 2,
  meta: null,
  tags: ['a', 'b']
}

describe('layoutTreeGraph', () => {
  it('construye nodos, aristas y posiciones deterministas', () => {
    const layout = layoutTreeGraph(data, { nodeName: 'config' })
    expect(layout.nodes).toHaveLength(8)
    expect(layout.edges).toHaveLength(7)
    expect(layout.truncated).toBe(false)
    expect(layout.nodes[0]).toMatchObject({
      id: 'root',
      label: 'config',
      type: 'object',
      depth: 0,
      parentId: null,
      childCount: 5
    })
    const root = layout.nodes[0]!
    const children = layout.nodes.filter((node) => node.parentId === root.id)
    expect(children.map((node) => node.label)).toEqual([
      'nombre',
      'activo',
      'version',
      'meta',
      'tags'
    ])
    expect(new Set(layout.nodes.map((node) => node.id)).size).toBe(layout.nodes.length)
    expect(layout.width).toBeGreaterThan(0)
    expect(layout.height).toBeGreaterThan(0)
    // Determinista: mismos datos => mismas coordenadas
    expect(layoutTreeGraph(data, { nodeName: 'config' })).toEqual(layout)
  })

  it('representa primitivos y vacíos como nodo raíz sin hijos', () => {
    for (const value of [null, 'hola', 42, true, {}, []]) {
      const layout = layoutTreeGraph(value, { nodeName: 'raíz' })
      expect(layout.nodes).toHaveLength(1)
      expect(layout.edges).toEqual([])
      expect(layout.nodes[0]?.childCount).toBe(
        typeof value === 'object' && value !== null ? Object.keys(value).length : 0
      )
    }
  })

  it('pliega hijos al marcar un nodo como colapsado y los despliega al quitarlo', () => {
    const folderId = graphNodeId(['meta'])
    const layout = layoutTreeGraph(
      { meta: { a: { b: 1 }, c: 2 }, otro: 3 },
      { collapsed: new Set([folderId]) }
    )
    const folder = layout.nodes.find((node) => node.id === folderId)
    expect(folder?.collapsed).toBe(true)
    expect(layout.nodes.some((node) => node.path[1] === 'meta' && node.depth > 1)).toBe(false)
    expect(layout.hiddenByCollapse).toBeGreaterThan(0)

    const collapsedRoot = layoutTreeGraph(data, { collapsed: new Set(['root']) })
    expect(collapsedRoot.nodes).toHaveLength(1)
    expect(collapsedRoot.nodes[0]?.collapsed).toBe(true)
    expect(collapsedRoot.edges).toEqual([])
  })

  it('respeta maxNodes y marca truncated', () => {
    const big = Array.from({ length: 40 }, (_, index) => ({ id: index }))
    const layout = layoutTreeGraph(big, { maxNodes: 10 })
    expect(layout.nodes).toHaveLength(10)
    expect(layout.truncated).toBe(true)
    expect(layout.nodes.length).toBeLessThanOrEqual(10)
  })

  it('expone previews y tipos legibles', () => {
    expect(valueType(null)).toBe('null')
    expect(valueType(['a'])).toBe('array')
    expect(valueType({ a: 1 })).toBe('object')
    expect(valueType('x')).toBe('string')
    expect(valueType(1)).toBe('number')
    expect(valueType(false)).toBe('boolean')
    expect(nodePreview([1, 2])).toBe('[ 2 elementos ]')
    expect(nodePreview({ a: 1 })).toBe('{ 1 campo }')
    expect(nodePreview('texto')).toBe('"texto"')
    expect(nodePreview(null)).toBe('null')
    expect(formatGraphPath([])).toBe('raíz')
    expect(formatGraphPath(['pedidos', 0, 'cliente'])).toBe('pedidos[0].cliente')
    expect(formatGraphPath([0, 'x'])).toBe('[0].x')
    expect(formatGraphValue({ a: 1 })).toBe('{\n  "a": 1\n}')
    expect(formatGraphValue('x'.repeat(300)).length).toBeLessThanOrEqual(401)
  })
})
