import type { DataValue, Path } from './types'

export type GraphValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null'

export interface GraphNode {
  id: string
  path: Path
  label: string
  type: GraphValueType
  preview: string
  depth: number
  /** Coordenada X del centro del nodo. */
  x: number
  /** Coordenada Y del centro del nodo. */
  y: number
  parentId: string | null
  childCount: number
  collapsed: boolean
}

export interface GraphEdge {
  id: string
  from: string
  to: string
}

export interface GraphLayout {
  nodes: GraphNode[]
  edges: GraphEdge[]
  width: number
  height: number
  truncated: boolean
  hiddenByCollapse: number
}

export interface GraphLayoutOptions {
  nodeName?: string
  collapsed?: ReadonlySet<string>
  maxNodes?: number
  nodeGapX?: number
  levelGapY?: number
  padding?: number
}

const DEFAULTS = {
  maxNodes: 240,
  nodeGapX: 200,
  levelGapY: 92,
  padding: 56
}

export function valueType(value: DataValue): GraphValueType {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object') return 'object'
  return typeof value as 'string' | 'number' | 'boolean'
}

function childCountOf(value: DataValue): number {
  if (Array.isArray(value)) return value.length
  if (value !== null && typeof value === 'object') return Object.keys(value).length
  return 0
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function nodePreview(value: DataValue): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    const count = value.length
    return `[ ${count} ${count === 1 ? 'elemento' : 'elementos'} ]`
  }
  if (typeof value === 'object') {
    const count = Object.keys(value).length
    return `{ ${count} ${count === 1 ? 'campo' : 'campos'} }`
  }
  if (typeof value === 'string') return `"${truncate(value, 22)}"`
  return String(value)
}

export function graphNodeId(path: Path): string {
  return path.length === 0 ? 'root' : `n:${path.map((segment) => String(segment)).join('\u001f')}`
}

interface DraftNode {
  id: string
  path: Path
  label: string
  type: GraphValueType
  preview: string
  depth: number
  parentId: string | null
  childCount: number
  collapsed: boolean
  children: DraftNode[]
  x: number
  y: number
}

function valueChildren(
  value: DataValue
): Array<{ label: string; segment: string | number; value: DataValue }> {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({ label: `[${index}]`, segment: index, value: item }))
  }
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).map((key) => ({
      label: key,
      segment: key,
      value: value[key] as DataValue
    }))
  }
  return []
}

/**
 * Calcula un layout de árbol ordenado (izquierda a derecha por hojas) para
 * representar el árbol canónico como grafo. Es puro y determinista.
 */
export function layoutTreeGraph(data: DataValue, options: GraphLayoutOptions = {}): GraphLayout {
  const maxNodes = Math.max(1, options.maxNodes ?? DEFAULTS.maxNodes)
  const nodeGapX = options.nodeGapX ?? DEFAULTS.nodeGapX
  const levelGapY = options.levelGapY ?? DEFAULTS.levelGapY
  const padding = options.padding ?? DEFAULTS.padding
  const collapsed = options.collapsed ?? new Set<string>()

  let visited = 0
  let truncated = false
  let hiddenByCollapse = 0
  const edges: GraphEdge[] = []
  const roots: DraftNode[] = []

  const build = (
    value: DataValue,
    path: Path,
    label: string,
    depth: number,
    parentId: string | null
  ): DraftNode | null => {
    if (visited >= maxNodes) {
      truncated = true
      return null
    }
    visited += 1
    const id = graphNodeId(path)
    const count = childCountOf(value)
    const isCollapsed = count > 0 && collapsed.has(id)
    const node: DraftNode = {
      id,
      path,
      label,
      type: valueType(value),
      preview: nodePreview(value),
      depth,
      parentId,
      childCount: count,
      collapsed: isCollapsed,
      children: [],
      x: 0,
      y: 0
    }
    if (parentId) edges.push({ id: `${parentId}->${id}`, from: parentId, to: id })
    if (count > 0) {
      if (isCollapsed) {
        hiddenByCollapse += count
      } else {
        const children = valueChildren(value)
        for (const child of children) {
          const built = build(child.value, [...path, child.segment], child.label, depth + 1, id)
          if (built) node.children.push(built)
          else hiddenByCollapse += 1
        }
      }
    }
    return node
  }

  const rootLabel = options.nodeName?.trim() ? options.nodeName.trim() : 'raíz'
  const root = build(data, [], rootLabel, 0, null)
  if (root) roots.push(root)

  // Asigna X secuencial a las hojas visibles; los padres centran a sus hijos.
  let nextLeafX = 0
  const assign = (node: DraftNode): number => {
    if (node.children.length === 0) {
      node.x = nextLeafX
      nextLeafX += nodeGapX
      return node.x
    }
    const childXs = node.children.map((child) => assign(child))
    node.x = (childXs[0]! + childXs[childXs.length - 1]!) / 2
    return node.x
  }
  for (const rootNode of roots) assign(rootNode)

  const flat: DraftNode[] = []
  const collect = (node: DraftNode): void => {
    flat.push(node)
    for (const child of node.children) collect(child)
  }
  for (const rootNode of roots) collect(rootNode)

  const maxLeafX = Math.max(0, nextLeafX - nodeGapX)
  let maxDepth = 0
  for (const node of flat) {
    node.y = node.depth * levelGapY
    maxDepth = Math.max(maxDepth, node.depth)
  }

  const nodes: GraphNode[] = flat.map((node) => ({
    id: node.id,
    path: node.path,
    label: node.label,
    type: node.type,
    preview: node.preview,
    depth: node.depth,
    x: node.x + padding,
    y: node.y + padding,
    parentId: node.parentId,
    childCount: node.childCount,
    collapsed: node.collapsed
  }))

  return {
    nodes,
    edges,
    width: maxLeafX + padding * 2 + nodeGapX * 0.2,
    height: maxDepth * levelGapY + padding * 2,
    truncated,
    hiddenByCollapse
  }
}

/** Ruta legible para mostrar en la UI (raíz vacía). */
export function formatGraphPath(path: Path): string {
  if (path.length === 0) return 'raíz'
  return path
    .map((segment, index) =>
      typeof segment === 'number' ? `[${segment}]` : index === 0 ? segment : `.${segment}`
    )
    .join('')
}

export function formatGraphValue(value: DataValue | undefined): string {
  if (value === undefined) return ''
  try {
    const text = JSON.stringify(value, null, 2)
    if (text.length > 400) return `${text.slice(0, 400)}…`
    return text
  } catch {
    return String(value)
  }
}
