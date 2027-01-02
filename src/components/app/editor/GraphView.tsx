import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent
} from 'react'
import { Download, FileImage, LocateFixed, Maximize2, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import {
  formatGraphPath,
  formatGraphValue,
  layoutTreeGraph,
  type GraphNode
} from '@/domain/node/graph-layout'
import { getAtPath } from '@/domain/node/tree-ops'
import { pathKey } from './tree-utils'
import type { Path } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { useEditorStore } from '@/stores/editor'

const copy = es.app.editor.graph

const NODE_WIDTH = 168
const NODE_HEIGHT = 50
const MIN_SCALE = 0.12
const MAX_SCALE = 1.8

interface ViewState {
  x: number
  y: number
  scale: number
}

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

function shortLabel(label: string): string {
  return label.length > 15 ? `${label.slice(0, 14)}…` : label
}

export function GraphView() {
  const node = useEditorStore((state) => state.node)
  const { toast } = useToast()
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [selected, setSelected] = useState<Path | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 })
  const dragRef = useRef<{
    pointerId: number
    x: number
    y: number
    startX: number
    startY: number
  } | null>(null)
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchRef = useRef<{
    distance: number
    scale: number
    midX: number
    midY: number
    viewX: number
    viewY: number
  } | null>(null)
  const [dragging, setDragging] = useState(false)

  const data = node?.data ?? null
  const layout = useMemo(
    () => layoutTreeGraph(data, { nodeName: node?.name, collapsed }),
    [data, node?.name, collapsed]
  )

  useEffect(() => {
    // Vista inicial legible: los nodos internos distintos de la raíz empiezan plegados.
    const full = layoutTreeGraph(data, { nodeName: node?.name })
    const initial = new Set<string>()
    for (const item of full.nodes) {
      if (item.depth >= 1 && item.childCount > 0) initial.add(item.id)
    }
    setCollapsed(initial)
    setSelected(null)
    // Solo al cambiar de nodo; plegar/desplegar después es cosa del usuario.
  }, [node?.id])

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const update = () => {
      const rect = element.getBoundingClientRect()
      setSize({ width: rect.width, height: rect.height })
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const fit = useCallback(() => {
    const element = containerRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const width = rect.width || size.width
    const height = rect.height || size.height
    if (width <= 0 || height <= 0) return
    const scale = clampScale(
      Math.min(1.1, (width - 32) / layout.width, (height - 32) / layout.height)
    )
    setView({
      x: (width - layout.width * scale) / 2,
      y: Math.max(12, (height - layout.height * scale) / 2),
      scale
    })
  }, [layout.width, layout.height, size.width, size.height])

  useEffect(() => {
    fit()
  }, [fit, node?.id])

  const zoomBy = (factor: number) => {
    setView((current) => {
      const nextScale = clampScale(current.scale * factor)
      const ratio = nextScale / current.scale
      const cx = size.width / 2
      const cy = size.height / 2
      return {
        scale: nextScale,
        x: cx - (cx - current.x) * ratio,
        y: cy - (cy - current.y) * ratio
      }
    })
  }

  const toggleNode = (graphNode: GraphNode) => {
    setSelected(graphNode.path)
    if (graphNode.childCount === 0) return
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(graphNode.id)) next.delete(graphNode.id)
      else next.add(graphNode.id)
      return next
    })
  }

  const findNeighbor = (from: GraphNode, key: string): GraphNode | null => {
    let best: GraphNode | null = null
    let bestScore = Number.POSITIVE_INFINITY
    for (const candidate of layout.nodes) {
      if (candidate.id === from.id) continue
      const dx = candidate.x - from.x
      const dy = candidate.y - from.y
      if (key === 'ArrowRight' && dx <= 12) continue
      if (key === 'ArrowLeft' && dx >= -12) continue
      if (key === 'ArrowDown' && dy <= 8) continue
      if (key === 'ArrowUp' && dy >= -8) continue
      const horizontal = key === 'ArrowLeft' || key === 'ArrowRight'
      const primary = horizontal ? Math.abs(dx) : Math.abs(dy)
      const perpendicular = horizontal ? Math.abs(dy) : Math.abs(dx)
      const score = primary + perpendicular * 2.2
      if (score < bestScore) {
        bestScore = score
        best = candidate
      }
    }
    return best
  }

  const onNodeKeyDown = (event: KeyboardEvent<SVGGElement>, graphNode: GraphNode) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggleNode(graphNode)
      return
    }
    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown'
    ) {
      event.preventDefault()
      const neighbor = findNeighbor(graphNode, event.key)
      if (!neighbor) return
      setSelected(neighbor.path)
      const host = event.currentTarget.closest('.graph-canvas')
      if (host) {
        const targetKey = pathKey(neighbor.path)
        const nodes = host.querySelectorAll<SVGGElement>('.gr-node')
        for (const element of nodes) {
          if (element.dataset.graphPath === targetKey) {
            element.focus()
            break
          }
        }
      }
    }
  }

  const goRoot = () => {
    const root = layout.nodes[0]
    setSelected([])
    if (!root) return
    setView((current) => ({
      ...current,
      x: size.width / 2 - root.x * current.scale,
      y: size.height / 2 - root.y * current.scale
    }))
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointersRef.current.size === 2) {
      const points = Array.from(pointersRef.current.values())
      const rect = event.currentTarget.getBoundingClientRect()
      const first = points[0]
      const second = points[1]
      if (first && second) {
        pinchRef.current = {
          distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
          scale: view.scale,
          midX: (first.x + second.x) / 2 - rect.left,
          midY: (first.y + second.y) / 2 - rect.top,
          viewX: view.x,
          viewY: view.y
        }
        dragRef.current = null
        setDragging(false)
      }
      return
    }
    const target = event.target
    if (target instanceof Element && target.closest('.gr-node')) return
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: view.x,
      startY: view.y
    }
    setDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    }
    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const points = Array.from(pointersRef.current.values())
      const first = points[0]
      const second = points[1]
      if (!first || !second) return
      const pinch = pinchRef.current
      const rect = event.currentTarget.getBoundingClientRect()
      const currentDistance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y))
      const nextScale = clampScale(pinch.scale * (currentDistance / pinch.distance))
      const midX = (first.x + second.x) / 2 - rect.left
      const midY = (first.y + second.y) / 2 - rect.top
      const worldX = (pinch.midX - pinch.viewX) / pinch.scale
      const worldY = (pinch.midY - pinch.viewY) / pinch.scale
      setView({
        scale: nextScale,
        x: midX - worldX * nextScale,
        y: midY - worldY * nextScale
      })
      return
    }
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setView((current) => ({
      ...current,
      x: drag.startX + (event.clientX - drag.x),
      y: drag.startY + (event.clientY - drag.y)
    }))
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (dragRef.current && dragRef.current.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      dragRef.current = null
      setDragging(false)
    }
  }

  const buildExportSvg = (): string | null => {
    const source = svgRef.current
    if (!source) return null
    const width = Math.max(320, Math.round(size.width || 1000))
    const height = Math.max(240, Math.round(size.height || 560))
    const clone = source.cloneNode(true) as SVGSVGElement
    const sourceElements = [source, ...Array.from(source.querySelectorAll('*'))]
    const cloneElements = [clone, ...Array.from(clone.querySelectorAll('*'))]
    const props = [
      'fill',
      'fill-opacity',
      'stroke',
      'stroke-width',
      'stroke-opacity',
      'stroke-dasharray',
      'opacity',
      'font-family',
      'font-size',
      'font-weight',
      'letter-spacing',
      'text-anchor',
      'display'
    ]
    sourceElements.forEach((element, index) => {
      const target = cloneElements[index] as SVGElement | undefined
      if (!target) return
      const computed = getComputedStyle(element)
      const style = props.map((prop) => `${prop}:${computed.getPropertyValue(prop)}`).join(';')
      target.setAttribute('style', style)
    })
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(width))
    clone.setAttribute('height', String(height))
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`)
    const rootStyle = getComputedStyle(document.documentElement)
    const background = rootStyle.getPropertyValue('--nodi-surface').trim() || '#ffffff'
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    rect.setAttribute('width', '100%')
    rect.setAttribute('height', '100%')
    rect.setAttribute('fill', background)
    clone.insertBefore(rect, clone.firstChild)
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title')
    title.textContent = node?.name ?? 'Nodi'
    clone.insertBefore(title, clone.firstChild)
    return new XMLSerializer().serializeToString(clone)
  }

  const saveBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleExportSvg = () => {
    const text = buildExportSvg()
    if (!text || !node) {
      toast(copy.exportError, { tone: 'error' })
      return
    }
    saveBlob(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }), `${node.name}-grafo.svg`)
    toast(copy.exported, { tone: 'success', detail: `${node.name}-grafo.svg` })
  }

  const handleExportPng = async () => {
    const text = buildExportSvg()
    if (!text || !node) {
      toast(copy.exportError, { tone: 'error' })
      return
    }
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }))
      const image = new Image()
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('No image'))
        image.src = url
      })
      const width = Math.max(320, Math.round(size.width || 1000))
      const height = Math.max(240, Math.round(size.height || 560))
      const canvas = document.createElement('canvas')
      canvas.width = width * 2
      canvas.height = height * 2
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No canvas')
      context.scale(2, 2)
      context.drawImage(image, 0, 0, width, height)
      URL.revokeObjectURL(url)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('No blob')
      saveBlob(blob, `${node.name}-grafo.png`)
      toast(copy.exported, { tone: 'success', detail: `${node.name}-grafo.png` })
    } catch {
      toast(copy.exportError, { tone: 'error' })
    }
  }

  if (!node) return null

  const selectedValue = selected !== null ? getAtPath(node.data, selected) : null
  const selectedPreview =
    selectedValue && selectedValue.ok ? formatGraphValue(selectedValue.value) : ''

  return (
    <div className="graph-view">
      <div className="graph-toolbar">
        <div className="graph-meta">
          <p className="graph-hint">{copy.hint}</p>
          <span className="graph-count" aria-live="polite">
            {layout.nodes.length} {copy.nodes} · {layout.edges.length} {copy.edges}
            {layout.hiddenByCollapse > 0 ? ` · ${layout.hiddenByCollapse} ${copy.hidden}` : ''}
          </span>
        </div>
        <div className="graph-controls" role="group" aria-label={copy.controlsLabel}>
          <Button
            variant="secondary"
            size="sm"
            icon={<Minus size={14} aria-hidden="true" />}
            onClick={() => zoomBy(0.85)}
            aria-label={copy.zoomOut}
            title={copy.zoomOut}
          >
            <span className="sr-only">{copy.zoomOut}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus size={14} aria-hidden="true" />}
            onClick={() => zoomBy(1.18)}
            aria-label={copy.zoomIn}
            title={copy.zoomIn}
          >
            <span className="sr-only">{copy.zoomIn}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<LocateFixed size={14} aria-hidden="true" />}
            onClick={goRoot}
            aria-label={copy.goRoot}
            title={copy.goRoot}
          >
            <span className="sr-only">{copy.goRoot}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Maximize2 size={14} aria-hidden="true" />}
            onClick={fit}
            aria-label={copy.fit}
            title={copy.fit}
          >
            {copy.fit}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download size={14} aria-hidden="true" />}
            onClick={handleExportSvg}
            aria-label={copy.exportSvg}
            title={copy.exportSvg}
          >
            <span className="sr-only">{copy.exportSvg}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<FileImage size={14} aria-hidden="true" />}
            onClick={() => void handleExportPng()}
            aria-label={copy.exportPng}
            title={copy.exportPng}
          >
            <span className="sr-only">{copy.exportPng}</span>
          </Button>
        </div>
      </div>

      {layout.truncated ? (
        <p className="graph-truncated" role="status">
          {copy.truncated.replace('{count}', String(layout.nodes.length))}
        </p>
      ) : null}

      <div
        ref={containerRef}
        className={`graph-canvas${dragging ? ' is-dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <svg
          ref={svgRef}
          className="graph-svg"
          role="group"
          aria-label={copy.ariaLabel}
          width="100%"
          height="100%"
        >
          <defs>
            <linearGradient id="graph-edge-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--nodi-brand)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--nodi-format-csv)" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
            {layout.edges.map((edge) => {
              const from = layout.nodes.find((item) => item.id === edge.from)
              const to = layout.nodes.find((item) => item.id === edge.to)
              if (!from || !to) return null
              const y1 = from.y + NODE_HEIGHT / 2
              const y2 = to.y - NODE_HEIGHT / 2
              const mid = (y1 + y2) / 2
              return (
                <path
                  key={edge.id}
                  className="gr-edge"
                  d={`M ${from.x} ${y1} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${y2}`}
                />
              )
            })}
            {layout.nodes.map((graphNode) => {
              const isSelected =
                selected !== null &&
                selected.length === graphNode.path.length &&
                selected.every((segment, index) => segment === graphNode.path[index])
              const label = graphNode.depth === 0 ? graphNode.label : shortLabel(graphNode.label)
              return (
                <g
                  key={graphNode.id}
                  className={`gr-node${isSelected ? ' is-selected' : ''}${
                    graphNode.collapsed ? ' is-collapsed' : ''
                  }`}
                  data-type={graphNode.type}
                  data-collapsed={graphNode.collapsed ? 'true' : undefined}
                  data-depth={graphNode.depth}
                  data-graph-path={pathKey(graphNode.path)}
                  transform={`translate(${graphNode.x} ${graphNode.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${label} · ${graphNode.preview}${
                    graphNode.childCount > 0
                      ? ` · ${graphNode.collapsed ? '+' : ''}${graphNode.childCount} · ${
                          graphNode.collapsed ? copy.expand : copy.collapse
                        }`
                      : ''
                  }`}
                  onClick={() => toggleNode(graphNode)}
                  onKeyDown={(event) => onNodeKeyDown(event, graphNode)}
                >
                  <title>{`${formatGraphPath(graphNode.path)} · ${graphNode.preview}`}</title>
                  <rect
                    className="gr-node-card"
                    x={-NODE_WIDTH / 2}
                    y={-NODE_HEIGHT / 2}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    rx={13}
                  />
                  <rect
                    className="gr-node-accent"
                    x={-NODE_WIDTH / 2}
                    y={-NODE_HEIGHT / 2 + 8}
                    width={3}
                    height={NODE_HEIGHT - 16}
                    rx={2}
                  />
                  <circle className="gr-node-dot" cx={-NODE_WIDTH / 2 + 18} cy={-5} r={4} />
                  <text className="gr-node-label" x={-NODE_WIDTH / 2 + 29} y={-2}>
                    {label}
                  </text>
                  <text className="gr-node-preview" x={-NODE_WIDTH / 2 + 17} y={13}>
                    {graphNode.preview}
                  </text>
                  {graphNode.childCount > 0 ? (
                    <g className="gr-node-badge">
                      <rect
                        x={NODE_WIDTH / 2 - 34}
                        y={-NODE_HEIGHT / 2 - 8}
                        width={40}
                        height={17}
                        rx={8.5}
                      />
                      <text x={NODE_WIDTH / 2 - 14} y={-20.5} textAnchor="middle">
                        {graphNode.collapsed ? '+' : ''}
                        {graphNode.childCount}
                      </text>
                    </g>
                  ) : null}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      <div className="graph-footer">
        {selected !== null ? (
          <>
            <span className="graph-selected-path">
              <strong>{copy.selected}:</strong> <code>{formatGraphPath(selected)}</code>
            </span>
            <code className="graph-selected-value">{selectedPreview}</code>
          </>
        ) : (
          <span className="graph-selected-path">{copy.selectHint}</span>
        )}
      </div>
    </div>
  )
}
