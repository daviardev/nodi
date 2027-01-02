import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import { ChevronDown, ChevronUp, Copy, GripVertical, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { flattenFlowSteps, validateFlow, type FlowValidationIssue } from '@/domain/flows/validate'
import type { FlowStep, StepType } from '@/domain/flows/types'
import type { NodeSummary } from '@/storage'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import {
  FLOW_TEMPLATES,
  getStepGroups,
  createDefaultStep,
  createTemplateSteps,
  describeStep,
  extractStepVariables,
  type FlowTemplateId
} from './flow-helpers'
import { FlowCanvas } from './FlowCanvas'
import { StepConfigFields } from './StepConfigFields'

const copy = es.app.apis.flow
const editorCopy = es.app.apis.editor

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

interface StepPickerProps {
  open: boolean
  onClose: () => void
  onSelect: (type: StepType) => void
  onTemplate: (templateId: FlowTemplateId) => void
}

function StepPicker({ open, onClose, onSelect, onTemplate }: StepPickerProps) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (open) setQuery('')
  }, [open])

  const needle = normalize(query.trim())
  const groups = getStepGroups()
    .map((group) => ({
      ...group,
      types: group.types.filter((type) => {
        if (needle.length === 0) return true
        return normalize(copy.stepTypes[type]).includes(needle) || normalize(type).includes(needle)
      })
    }))
    .filter((group) => group.types.length > 0)

  return (
    <Dialog open={open} onClose={onClose} title={copy.pickerTitle} size="md">
      <div className="ap-picker">
        <Input
          type="search"
          aria-label={copy.pickerSearch}
          placeholder={copy.pickerSearch}
          value={query}
          autoFocus
          onChange={(event) => setQuery(event.target.value)}
        />
        {needle.length === 0 ? (
          <section className="ap-picker-group">
            <h3>{copy.templatesTitle}</h3>
            <div className="ap-picker-grid">
              {FLOW_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className="ap-picker-item"
                  onClick={() => onTemplate(template.id)}
                >
                  <span className="ap-picker-label">{template.label}</span>
                  <code>{template.description}</code>
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {groups.length === 0 ? (
          <p className="ap-picker-empty">{copy.pickerEmpty}</p>
        ) : (
          groups.map((group) => (
            <section key={group.id} className="ap-picker-group">
              <h3>{group.label}</h3>
              <div className="ap-picker-grid">
                {group.types.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="ap-picker-item"
                    onClick={() => onSelect(type)}
                  >
                    <span className="ap-picker-label">{copy.stepTypes[type]}</span>
                    <code>{type}</code>
                  </button>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </Dialog>
  )
}

function cloneWithFreshIds(step: FlowStep, used: Set<string>): FlowStep {
  const base = `${step.id}_copia`
  let id = base
  let counter = 2
  while (used.has(id)) {
    id = `${base}_${counter}`
    counter += 1
  }
  used.add(id)
  const config = JSON.parse(JSON.stringify(step.config)) as Record<string, unknown>
  if (step.type === 'condition') {
    const thenSteps = Array.isArray(config.then) ? (config.then as FlowStep[]) : []
    config.then = thenSteps.map((child) => cloneWithFreshIds(child, used))
    if (Array.isArray(config.else)) {
      config.else = (config.else as FlowStep[]).map((child) => cloneWithFreshIds(child, used))
    }
  }
  if (step.type === 'loop') {
    const loopSteps = Array.isArray(config.steps) ? (config.steps as FlowStep[]) : []
    config.steps = loopSteps.map((child) => cloneWithFreshIds(child, used))
  }
  return {
    ...step,
    id,
    config,
    ...(step.position ? { position: { x: step.position.x + 32, y: step.position.y + 32 } } : {})
  }
}

interface FlowListProps {
  steps: FlowStep[]
  onChange: (steps: FlowStep[]) => void
  rootSteps: FlowStep[]
  nodes: NodeSummary[]
  onJsonError: (key: string, message: string | null) => void
  depth: number
  issues: FlowValidationIssue[]
}

function FlowList({
  steps,
  onChange,
  rootSteps,
  nodes,
  onJsonError,
  depth,
  issues
}: FlowListProps) {
  const [pickerIndex, setPickerIndex] = useState<number | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const handleTemplate = (templateId: FlowTemplateId) => {
    const index = pickerIndex ?? steps.length
    const newSteps = createTemplateSteps(templateId, rootSteps)
    const next = [...steps.slice(0, index), ...newSteps, ...steps.slice(index)]
    setPickerIndex(null)
    onChange(next)
  }

  const handlePick = (type: StepType) => {
    const index = pickerIndex ?? steps.length
    const nextStep = createDefaultStep(type, rootSteps)
    const next = [...steps.slice(0, index), nextStep, ...steps.slice(index)]
    setPickerIndex(null)
    onChange(next)
  }

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= steps.length) return
    const next = [...steps]
    const current = next[index] as FlowStep
    const other = next[target] as FlowStep
    next[index] = other
    next[target] = current
    onChange(next)
  }

  const updateStep = (index: number, updated: FlowStep) => {
    const next = [...steps]
    next[index] = updated
    onChange(next)
  }

  const removeStep = (index: number) => {
    onChange(steps.filter((_, current) => current !== index))
  }

  const duplicateStep = (index: number) => {
    const source = steps[index]
    if (!source) return
    const used = new Set(flattenFlowSteps(rootSteps).map((step) => step.id))
    const clone = cloneWithFreshIds(source, used)
    const next = [...steps.slice(0, index + 1), clone, ...steps.slice(index + 1)]
    onChange(next)
  }

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null)
      setOverId(null)
      return
    }
    const from = steps.findIndex((step) => step.id === dragId)
    const to = steps.findIndex((step) => step.id === targetId)
    if (from === -1 || to === -1) {
      setDragId(null)
      setOverId(null)
      return
    }
    const next = [...steps]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved as FlowStep)
    setDragId(null)
    setOverId(null)
    onChange(next)
  }

  return (
    <div className={depth > 0 ? 'ap-flow-list ap-flow-list--nested' : 'ap-flow-list'}>
      {steps.length === 0 ? (
        <div className="ap-flow-empty">
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus size={14} aria-hidden="true" />}
            onClick={() => setPickerIndex(0)}
          >
            {copy.addStep}
          </Button>
        </div>
      ) : (
        <>
          <div className="ap-flow-add ap-flow-add--top">
            <Button variant="ghost" size="sm" onClick={() => setPickerIndex(0)}>
              + {copy.addBranchStep}
            </Button>
          </div>
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={
                overId === step.id && dragId && dragId !== step.id
                  ? 'ap-step-wrap is-drop-target'
                  : 'ap-step-wrap'
              }
              onDragOver={(event) => {
                if (!dragId) return
                event.preventDefault()
                setOverId(step.id)
              }}
              onDrop={(event) => {
                event.preventDefault()
                handleDrop(step.id)
              }}
            >
              <StepCard
                step={step}
                nodes={nodes}
                rootSteps={rootSteps}
                depth={depth}
                issues={issues.filter((issue) => issue.stepId === step.id)}
                allIssues={issues}
                canMoveUp={index > 0}
                canMoveDown={index < steps.length - 1}
                dragProps={{
                  draggable: true,
                  onDragStart: (event) => {
                    setDragId(step.id)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', step.id)
                  },
                  onDragEnd: () => {
                    setDragId(null)
                    setOverId(null)
                  }
                }}
                onUpdate={(updated) => updateStep(index, updated)}
                onMove={(direction) => moveStep(index, direction)}
                onDuplicate={() => duplicateStep(index)}
                onRemove={() => removeStep(index)}
                onJsonError={onJsonError}
                onBranchChange={(branch, branchSteps) => {
                  const updated: FlowStep = {
                    ...step,
                    config: { ...step.config, [branch]: branchSteps }
                  }
                  updateStep(index, updated)
                }}
              />
              <div className="ap-flow-add">
                <Button variant="ghost" size="sm" onClick={() => setPickerIndex(index + 1)}>
                  + {copy.addStep}
                </Button>
              </div>
            </div>
          ))}
        </>
      )}
      <StepPicker
        open={pickerIndex !== null}
        onClose={() => setPickerIndex(null)}
        onSelect={handlePick}
        onTemplate={handleTemplate}
      />
    </div>
  )
}

interface StepCardProps {
  step: FlowStep
  nodes: NodeSummary[]
  rootSteps: FlowStep[]
  depth: number
  issues: FlowValidationIssue[]
  allIssues: FlowValidationIssue[]
  canMoveUp: boolean
  canMoveDown: boolean
  dragProps: {
    draggable: boolean
    onDragStart: (event: DragEvent<HTMLElement>) => void
    onDragEnd: () => void
  }
  onUpdate: (step: FlowStep) => void
  onMove: (direction: -1 | 1) => void
  onDuplicate: () => void
  onRemove: () => void
  onJsonError: (key: string, message: string | null) => void
  onBranchChange: (branch: 'then' | 'else' | 'steps', steps: FlowStep[]) => void
}

function StepCard({
  step,
  nodes,
  rootSteps,
  depth,
  issues,
  allIssues,
  canMoveUp,
  canMoveDown,
  dragProps,
  onUpdate,
  onMove,
  onDuplicate,
  onRemove,
  onJsonError,
  onBranchChange
}: StepCardProps) {
  const [expanded, setExpanded] = useState(depth === 0)
  const variables = useMemo(() => extractStepVariables(step), [step])
  const summary = describeStep(step, nodes)
  const thenSteps =
    step.type === 'condition' && Array.isArray(step.config.then)
      ? (step.config.then as FlowStep[])
      : []
  const elseSteps =
    step.type === 'condition' && Array.isArray(step.config.else)
      ? (step.config.else as FlowStep[])
      : []
  const loopSteps =
    step.type === 'loop' && Array.isArray(step.config.steps)
      ? (step.config.steps as FlowStep[])
      : []
  const toggleContinueOnError = step.type !== 'response' && step.type !== 'condition'

  return (
    <article className={`ap-step ${issues.length > 0 ? 'has-issues' : ''}`}>
      <header className="ap-step-head">
        <span
          className="ap-step-drag"
          title={copy.dragHandle}
          aria-label={copy.dragHandle}
          role="img"
          {...dragProps}
        >
          <GripVertical size={15} aria-hidden="true" />
        </span>
        <Badge tone="neutral" className="ap-step-type">
          {copy.stepTypes[step.type]}
        </Badge>
        <input
          className="ap-step-name"
          aria-label={copy.stepName}
          value={step.name}
          onChange={(event) => onUpdate({ ...step, name: event.target.value })}
        />
        <span className="ap-step-summary" title={summary}>
          {summary}
        </span>
        <div className="ap-step-actions">
          <IconButton label={copy.duplicate} size="sm" onClick={onDuplicate}>
            <Copy size={14} aria-hidden="true" />
          </IconButton>
          <IconButton
            label={copy.moveUp}
            size="sm"
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
          >
            <ChevronUp size={15} aria-hidden="true" />
          </IconButton>
          <IconButton
            label={copy.moveDown}
            size="sm"
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </IconButton>
          <IconButton label={copy.remove} size="sm" variant="danger" onClick={onRemove}>
            <Trash2 size={14} aria-hidden="true" />
          </IconButton>
          <IconButton
            label={copy.toggle}
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? (
              <ChevronUp size={15} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} aria-hidden="true" />
            )}
          </IconButton>
        </div>
      </header>

      {expanded ? (
        <div className="ap-step-body">
          <div className="ap-step-meta">
            <code className="ap-step-id">{step.id}</code>
            {toggleContinueOnError ? (
              <label className="ap-checkbox">
                <input
                  type="checkbox"
                  checked={step.continueOnError === true}
                  onChange={(event) =>
                    onUpdate({ ...step, continueOnError: event.target.checked || undefined })
                  }
                />
                <span>{copy.continueOnError}</span>
              </label>
            ) : null}
          </div>

          <StepConfigFields
            step={step}
            nodes={nodes}
            onChange={onUpdate}
            onJsonError={onJsonError}
          />

          {step.type === 'loop' ? (
            <div className="ap-branches">
              <section className="ap-branch ap-branch--loop">
                <h4>{copy.loop.body}</h4>
                <FlowList
                  steps={loopSteps}
                  onChange={(next) => onBranchChange('steps', next)}
                  rootSteps={rootSteps}
                  nodes={nodes}
                  onJsonError={onJsonError}
                  depth={depth + 1}
                  issues={allIssues}
                />
              </section>
            </div>
          ) : null}

          {step.type === 'condition' ? (
            <div className="ap-branches">
              <section className="ap-branch ap-branch--then">
                <h4>{copy.condition.then}</h4>
                <FlowList
                  steps={thenSteps}
                  onChange={(next) => onBranchChange('then', next)}
                  rootSteps={rootSteps}
                  nodes={nodes}
                  onJsonError={onJsonError}
                  depth={depth + 1}
                  issues={allIssues}
                />
              </section>
              <section className="ap-branch ap-branch--else">
                <h4>{copy.condition.else}</h4>
                <FlowList
                  steps={elseSteps}
                  onChange={(next) => onBranchChange('else', next)}
                  rootSteps={rootSteps}
                  nodes={nodes}
                  onJsonError={onJsonError}
                  depth={depth + 1}
                  issues={allIssues}
                />
              </section>
            </div>
          ) : null}

          <div className="ap-step-vars">
            <span>{copy.variables}</span>
            {variables.length === 0 ? (
              <small>{copy.noVariables}</small>
            ) : (
              <div className="ap-chips">
                {variables.map((variable) => (
                  <code key={variable} className="ap-chip">
                    {`{{${variable}}}`}
                  </code>
                ))}
              </div>
            )}
          </div>

          {issues.length > 0 ? (
            <ul className="ap-step-issues" role="alert">
              {issues.map((issue, index) => (
                <li key={`${issue.code}-${index}`}>{localizeMessage(issue.message)}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

function FlowMap({
  steps,
  nodes,
  depth = 0
}: {
  steps: FlowStep[]
  nodes: NodeSummary[]
  depth?: number
}) {
  if (steps.length === 0) return null
  return (
    <ol className="ap-map-list" style={{ marginLeft: depth > 0 ? 18 : 0 }}>
      {steps.map((step) => {
        const thenSteps =
          step.type === 'condition' && Array.isArray(step.config.then)
            ? (step.config.then as FlowStep[])
            : []
        const elseSteps =
          step.type === 'condition' && Array.isArray(step.config.else)
            ? (step.config.else as FlowStep[])
            : []
        const loopSteps =
          step.type === 'loop' && Array.isArray(step.config.steps)
            ? (step.config.steps as FlowStep[])
            : []
        return (
          <li key={step.id} className="ap-map-node">
            <div className={`ap-map-step ap-map-step--${step.type.replace(/[^a-z]/g, '-')}`}>
              <span className="ap-map-type">{copy.stepTypes[step.type]}</span>
              <strong>{step.name || step.id}</strong>
              <code>{describeStep(step, nodes) || step.id}</code>
            </div>
            {thenSteps.length > 0 ? (
              <div className="ap-map-branch">
                <span>{copy.condition.then}</span>
                <FlowMap steps={thenSteps} nodes={nodes} depth={depth + 1} />
              </div>
            ) : null}
            {elseSteps.length > 0 ? (
              <div className="ap-map-branch">
                <span>{copy.condition.else}</span>
                <FlowMap steps={elseSteps} nodes={nodes} depth={depth + 1} />
              </div>
            ) : null}
            {loopSteps.length > 0 ? (
              <div className="ap-map-branch">
                <span>{copy.loop.body}</span>
                <FlowMap steps={loopSteps} nodes={nodes} depth={depth + 1} />
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

export interface FlowEditorProps {
  steps: FlowStep[]
  onChange: (steps: FlowStep[]) => void
  nodes: NodeSummary[]
  onDraftInvalidChange?: (invalid: boolean) => void
}

export function FlowEditor({ steps, onChange, nodes, onDraftInvalidChange }: FlowEditorProps) {
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({})
  const [view, setView] = useState<'stack' | 'map' | 'canvas'>('stack')

  const handleJsonError = useCallback((key: string, message: string | null) => {
    setJsonErrors((prev) => {
      const next = { ...prev }
      if (message) next[key] = message
      else delete next[key]
      return next
    })
  }, [])

  const hasJsonErrors = Object.keys(jsonErrors).length > 0
  useEffect(() => {
    onDraftInvalidChange?.(hasJsonErrors)
  }, [hasJsonErrors, onDraftInvalidChange])

  const validation = useMemo(() => validateFlow(steps), [steps])
  const stepIssueIds = new Set(validation.issues.map((issue) => issue.stepId).filter(Boolean))
  const generalIssues = validation.issues.filter(
    (issue) => !issue.stepId || !stepIssueIds.has(issue.stepId)
  )

  return (
    <div className="ap-flow">
      <div className="ap-flow-switch" role="group" aria-label={copy.mapTitle}>
        <button
          type="button"
          className={`ap-flow-switch-btn${view === 'stack' ? ' is-active' : ''}`}
          aria-pressed={view === 'stack'}
          onClick={() => setView('stack')}
        >
          {copy.viewStack}
        </button>
        <button
          type="button"
          className={`ap-flow-switch-btn${view === 'map' ? ' is-active' : ''}`}
          aria-pressed={view === 'map'}
          onClick={() => setView('map')}
        >
          {copy.viewMap}
        </button>
        <button
          type="button"
          className={`ap-flow-switch-btn${view === 'canvas' ? ' is-active' : ''}`}
          aria-pressed={view === 'canvas'}
          onClick={() => setView('canvas')}
        >
          {copy.viewCanvas}
        </button>
      </div>
      {view === 'stack' ? (
        <FlowList
          steps={steps}
          onChange={onChange}
          rootSteps={steps}
          nodes={nodes}
          onJsonError={handleJsonError}
          depth={0}
          issues={validation.issues}
        />
      ) : view === 'map' ? (
        <div className="ap-flow-map" role="region" aria-label={copy.mapTitle}>
          <p className="ap-field-hint">{copy.mapNotice}</p>
          {steps.length === 0 ? (
            <p className="ap-panel-empty">{copy.emptyText}</p>
          ) : (
            <FlowMap steps={steps} nodes={nodes} />
          )}
        </div>
      ) : (
        <FlowCanvas steps={steps} onChange={onChange} nodes={nodes} onJsonError={handleJsonError} />
      )}

      {validation.ok && !hasJsonErrors ? (
        <p className="ap-validation ap-validation--ok" role="status">
          ✓ {editorCopy.flowValid}
        </p>
      ) : (
        <div className="ap-validation ap-validation--error" role="status">
          <strong>{editorCopy.flowInvalid}</strong>
          <ul>
            {hasJsonErrors ? <li>{copy.invalidJson}</li> : null}
            {generalIssues.slice(0, 6).map((issue, index) => (
              <li key={`${issue.code}-${index}`}>{localizeMessage(issue.message)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function FlowValidationSummary({
  steps,
  hasDraftErrors
}: {
  steps: FlowStep[]
  hasDraftErrors: boolean
}) {
  const validation = useMemo(() => validateFlow(steps), [steps])
  if (validation.ok && !hasDraftErrors) return null
  return (
    <div className="ap-validation ap-validation--error" role="status">
      <strong>{editorCopy.flowInvalid}</strong>
      <ul>
        {validation.issues.slice(0, 6).map((issue, index) => (
          <li key={`${issue.code}-${index}`}>{localizeMessage(issue.message)}</li>
        ))}
      </ul>
    </div>
  )
}

export function EmptyFlow() {
  return <EmptyState title={copy.emptyTitle} text={copy.emptyText} />
}
