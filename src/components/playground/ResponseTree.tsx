import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { DataObject, DataValue } from '@/domain/node/types'
import { isDataObject } from '@/domain/node/value'
import { es } from '@/i18n/app-es'

interface ResponseTreeProps {
  data: DataValue
}

const copy = es.app.playground.response

function typeClass(value: DataValue): string {
  if (value === null) return 'is-null'
  if (typeof value === 'string') return 'is-string'
  if (typeof value === 'number') return 'is-number'
  if (typeof value === 'boolean') return 'is-boolean'
  if (Array.isArray(value)) return 'is-array'
  return 'is-object'
}

function previewValue(value: DataValue): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return Array.isArray(value) ? `[${value.length}]` : `{${Object.keys(value).length}}`
}

interface BranchProps {
  value: DataValue
  label: string | null
  depth: number
}

function Branch({ value, label, depth }: BranchProps) {
  const container = Array.isArray(value) || isDataObject(value)
  const entries: Array<[string, DataValue]> = Array.isArray(value)
    ? value.map((item, index) => [String(index), item])
    : isDataObject(value)
      ? Object.keys(value).map((key) => [key, (value as DataObject)[key] as DataValue])
      : []
  const [expanded, setExpanded] = useState(depth < 3)

  if (!container) {
    return (
      <div className="pg-tree-row" style={{ paddingLeft: depth * 14 }}>
        {label !== null ? <span className="pg-tree-key">{label}</span> : null}
        {label !== null ? <span className="pg-tree-colon">:</span> : null}
        <span className={`pg-tree-primitive ${typeClass(value)}`}>{previewValue(value)}</span>
      </div>
    )
  }

  const isArray = Array.isArray(value)
  return (
    <div className="pg-tree-branch">
      <div className="pg-tree-row" style={{ paddingLeft: depth * 14 }}>
        <button
          type="button"
          className="pg-tree-toggle"
          aria-label={expanded ? 'Colapsar' : 'Expandir'}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? (
            <ChevronDown size={13} aria-hidden="true" />
          ) : (
            <ChevronRight size={13} aria-hidden="true" />
          )}
        </button>
        {label !== null ? (
          <>
            <span className="pg-tree-key">{label}</span>
            <span className="pg-tree-colon">:</span>
          </>
        ) : null}
        <span className="pg-tree-summary">
          {isArray ? `Array[${entries.length}]` : `Objeto{${entries.length}}`}
        </span>
      </div>
      {expanded
        ? entries.map(([key, child]) => (
            <Branch key={key} value={child} label={key} depth={depth + 1} />
          ))
        : null}
    </div>
  )
}

/** Vista de árbol de solo lectura para respuestas del Playground. */
export function ResponseTree({ data }: ResponseTreeProps) {
  return (
    <div className="pg-tree" role="tree" aria-label={copy.tree}>
      <Branch value={data} label={null} depth={0} />
    </div>
  )
}
