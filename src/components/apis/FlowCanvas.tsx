import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { GripVertical, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  findFlowStep,
  layoutFlowCanvas,
  removeFlowStep,
  updateFlowStep
} from '@/domain/flows/canvas-layout'
import type { FlowStep } from '@/domain/flows/types'
import type { NodeSummary } from '@/storage'
import { es } from '@/i18n/app-es'
import { describeStep } from './flow-helpers'
import { StepConfigFields } from './StepConfigFields'

const copy = es.app.apis.flow

interface FlowCanvasProps {
  steps: FlowStep[]
  onChange: (steps: FlowStep[]) => void
  nodes: NodeSummary[]
  onJsonError: (key: string, message: string | null) => void
}

interface DragState {
  id: string
  startX: number
  startY: number
  originX: number
  originY: number
}

export function FlowCanvas({ steps, onChange, nodes, onJsonError }: FlowCanvasProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const stepsRef = useRef(steps)
  stepsRef.current = steps

  const layout = useMemo(() => layoutFlowCanvas(steps), [steps])
  const nodesById = useMemo(
    () => new Map(layout.nodes.map((node) => [node.id, node])),
    [layout.nodes]
  )
  const selectedStep =
    (selectedId ? findFlowStep(steps, selectedId) : null) ?? layout.nodes[0]?.step ?? null

  useEffect(() => {
    if (!draggingId) return
    const onMove = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const x = Math.max(0, drag.originX + event.clientX - drag.startX)
      const y = Math.max(0, drag.originY + event.clientY - drag.startY)
      onChange(
        updateFlowStep(stepsRef.current, drag.id, (step) => ({
          ...step,
          position: { x, y }
        }))
      )
    }
    const onEnd = () => {
      dragRef.current = null
      setDraggingId(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    }
  }, [draggingId, onChange])

  const startDrag = (event: PointerEvent<HTMLSpanElement>, id: string) => {
    const node = nodesById.get(id)
    if (!node) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y
    }
    setSelectedId(id)
    setDraggingId(id)
  }

  const handleNodeKeyDown = (event: KeyboardEvent<HTMLDivElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setSelectedId(id)
      return
    }
    const step = {
      ArrowLeft: [-12, 0],
      ArrowRight: [12, 0],
      ArrowUp: [0, -12],
      ArrowDown: [0, 12]
    }[event.key] as [number, number] | undefined
    if (!step) return
    event.preventDefault()
    setSelectedId(id)
    const node = nodesById.get(id)
    if (!node) return
    const [dx, dy] = step
    onChange(
      updateFlowStep(steps, id, (current) => {
        const baseX = current.position?.x ?? node.x
        const baseY = current.position?.y ?? node.y
        return {
          ...current,
          position: { x: Math.max(0, baseX + dx), y: Math.max(0, baseY + dy) }
        }
      })
    )
  }

  if (steps.length === 0) {
    return <p className="ap-panel-empty">{copy.emptyText}</p>
  }

  const updateSelected = (updated: FlowStep) => {
    onChange(updateFlowStep(steps, updated.id, () => updated))
  }

  const removeSelected = () => {
    if (!selectedStep) return
    onChange(removeFlowStep(steps, selectedStep.id))
    setSelectedId(null)
  }

  const canContinueOnError =
    selectedStep !== null && selectedStep.type !== 'response' && selectedStep.type !== 'condition'

  return (
    <div className="ap-canvas-layout">
      <div className="ap-canvas-head">
        <p className="ap-field-hint">{copy.canvasHint}</p>
      </div>
      <div className="ap-canvas-scroll">
        <div
          className="ap-canvas"
          style={{ width: layout.width, height: layout.height }}
          role="region"
          aria-label={copy.canvasTitle}
        >
          <svg
            className="ap-canvas-edges"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            <defs>
              <marker
                id="ap-canvas-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" className="ap-canvas-arrow" />
              </marker>
            </defs>
            {layout.edges.map((edge, index) => {
              const from = nodesById.get(edge.from)
              const to = nodesById.get(edge.to)
              if (!from || !to) return null
              const x1 = from.x + from.width / 2
              const y1 = from.y + from.height
              const x2 = to.x + to.width / 2
              const y2 = to.y
              const midY = (y1 + y2) / 2
              const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
              return (
                <g key={`${edge.from}-${edge.to}-${index}`}>
                  <path d={path} className="ap-canvas-edge" markerEnd="url(#ap-canvas-arrow)" />
                  {edge.label ? (
                    <text x={(x1 + x2) / 2 + 8} y={midY} className="ap-canvas-edge-label">
                      {edge.label}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </svg>
          {layout.nodes.map((node) => {
            const selected = selectedStep?.id === node.id
            return (
              <div
                key={node.id}
                className={`ap-canvas-node${selected ? ' is-selected' : ''}${
                  draggingId === node.id ? ' is-dragging' : ''
                }`}
                style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${copy.stepTypes[node.step.type]}: ${node.step.name || node.step.id}`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(event) => handleNodeKeyDown(event, node.id)}
              >
                <div className="ap-canvas-node-head">
                  <span
                    className="ap-canvas-drag"
                    title={copy.dragHandle}
                    onPointerDown={(event) => startDrag(event, node.id)}
                  >
                    <GripVertical size={14} aria-hidden="true" />
                  </span>
                  <Badge tone="brand" className="ap-canvas-type">
                    {copy.stepTypes[node.step.type]}
                  </Badge>
                  {node.branch ? <span className="ap-canvas-branch">{node.branch}</span> : null}
                </div>
                <strong className="ap-canvas-name">{node.step.name || node.step.id}</strong>
                <code className="ap-canvas-summary">
                  {describeStep(node.step, nodes) || node.id}
                </code>
              </div>
            )
          })}
        </div>
      </div>

      {selectedStep ? (
        <section className="ap-canvas-editor" aria-label={copy.canvasEditTitle}>
          <header className="ap-canvas-editor-head">
            <h3>{copy.canvasEditTitle}</h3>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 size={14} aria-hidden="true" />}
              onClick={removeSelected}
            >
              {copy.remove}
            </Button>
          </header>
          <Input
            label={copy.stepName}
            value={selectedStep.name}
            onChange={(event) => updateSelected({ ...selectedStep, name: event.target.value })}
          />
          <div className="ap-step-meta">
            <code className="ap-step-id">{selectedStep.id}</code>
            {canContinueOnError ? (
              <label className="ap-checkbox">
                <input
                  type="checkbox"
                  checked={selectedStep.continueOnError === true}
                  onChange={(event) =>
                    updateSelected({
                      ...selectedStep,
                      continueOnError: event.target.checked || undefined
                    })
                  }
                />
                <span>{copy.continueOnError}</span>
              </label>
            ) : null}
          </div>
          <StepConfigFields
            step={selectedStep}
            nodes={nodes}
            onChange={updateSelected}
            onJsonError={onJsonError}
          />
          {selectedStep.type === 'condition' || selectedStep.type === 'loop' ? (
            <p className="ap-field-hint">{copy.canvasBranchesHint}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
