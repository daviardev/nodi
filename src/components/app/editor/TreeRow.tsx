import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ChevronDown, ChevronRight, GripVertical, MoreHorizontal, Plus } from 'lucide-react'
import { CSS } from '@dnd-kit/utilities'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { IconButton } from '@/components/ui/IconButton'
import { formatPath } from '@/domain/node/path'
import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { isDataObject } from '@/domain/node/value'
import { es } from '@/i18n/es'
import { editorTypeOf, pathKey, VALUE_TYPES, type EditorValueType } from './tree-utils'

export interface TreeRowContext {
  collapsed: ReadonlySet<string>
  toggleCollapse: (key: string) => void
  autoEditPath: string | null
  consumeAutoEdit: () => void
  openMenu: (path: Path, x: number, y: number) => void
  addToContainer: (containerPath: Path) => void
  addSibling: (path: Path) => void
  duplicate: (path: Path) => void
  remove: (path: Path) => void
  wrap: (path: Path, kind: 'object' | 'array') => void
  renameKey: (path: Path, newKey: string) => string | null
  setValue: (path: Path, value: DataValue) => void
  changeType: (path: Path, type: EditorValueType) => void
  searchVisible: ReadonlySet<string> | null
  searchMatched: ReadonlySet<string>
  searchCurrent: string | null
}

interface TreeRowProps {
  path: Path
  labelKey: string | number
  value: DataValue
  depth: number
  isRoot?: boolean
  isArrayItem: boolean
  ctx: TreeRowContext
}

interface ChildEntry {
  key: string | number
  value: DataValue
  path: Path
}

function childEntries(value: DataObject | DataValue[]): ChildEntry[] {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({ key: index, value: item, path: [index] as Path }))
  }
  return Object.keys(value).map((key) => ({
    key,
    value: value[key] as DataValue,
    path: [key] as Path
  }))
}

const copy = es.app.editor.tree
const actions = es.app.editor.actions
const TREE_CHILD_PAGE = 100

export function TreeRow({
  path,
  labelKey,
  value,
  depth,
  isRoot = false,
  isArrayItem,
  ctx
}: TreeRowProps) {
  const rowId = pathKey(path)
  const rowRef = useRef<HTMLDivElement>(null)
  const keyInputRef = useRef<HTMLInputElement>(null)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: rowId,
    data: { path },
    disabled: isRoot || path.length === 0
  })

  const [visibleCount, setVisibleCount] = useState(TREE_CHILD_PAGE)
  const isObject = isDataObject(value)
  const isArray = Array.isArray(value)
  const isContainer = isObject || isArray
  const allEntries: ChildEntry[] = isContainer
    ? childEntries(value).map((entry) => ({
        ...entry,
        path: [...path, ...entry.path]
      }))
    : []
  const searchActive = ctx.searchVisible !== null
  const entries = searchActive
    ? allEntries.filter((entry) => ctx.searchVisible?.has(pathKey(entry.path)))
    : allEntries
  const shownEntries = entries.slice(0, visibleCount)
  const hasChildren = entries.length > 0
  const hiddenCount = entries.length - shownEntries.length
  const collapsed = searchActive ? false : ctx.collapsed.has(rowId)
  const isMatch = ctx.searchMatched.has(rowId)
  const isCurrent = ctx.searchCurrent === rowId
  const expanded = isContainer && hasChildren && !collapsed
  const label = formatPath(path)

  const canEditKey = !isRoot && !isArrayItem && typeof labelKey === 'string'
  const [editingKey, setEditingKey] = useState(false)
  const [keyDraft, setKeyDraft] = useState('')
  const [keyError, setKeyError] = useState<string | null>(null)

  const isAutoEdit = ctx.autoEditPath === rowId

  useEffect(() => {
    if (!isAutoEdit || !canEditKey) return
    setEditingKey(true)
    setKeyDraft(String(labelKey))
    setKeyError(null)
    ctx.consumeAutoEdit()
  }, [isAutoEdit, canEditKey, labelKey, ctx])

  useEffect(() => {
    if (!editingKey) return
    const input = keyInputRef.current
    input?.focus()
    input?.select()
  }, [editingKey])

  const beginEditKey = () => {
    if (!canEditKey) return
    setKeyDraft(String(labelKey))
    setKeyError(null)
    setEditingKey(true)
  }

  const cancelKey = () => {
    setEditingKey(false)
    setKeyError(null)
    ctx.consumeAutoEdit()
  }

  const commitKey = () => {
    if (!editingKey) return
    const nextKey = keyDraft.trim()
    const current = String(labelKey)
    if (nextKey === current) {
      cancelKey()
      return
    }
    if (nextKey.length === 0) {
      setKeyError(copy.keyRequired)
      return
    }
    const error = ctx.renameKey(path, nextKey)
    if (error) {
      setKeyError(error)
      return
    }
    setEditingKey(false)
    setKeyError(null)
    ctx.consumeAutoEdit()
  }

  const focusByPath = (rootEl: HTMLElement, targetPath: Path) => {
    const targetId = pathKey(targetPath)
    const rows = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-tree-row]'))
    rows.find((row) => row.dataset.treePath === targetId)?.focus()
  }

  const onRowKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    const rootEl = event.currentTarget.closest('[data-tree-root]')
    if (!(rootEl instanceof HTMLElement)) return
    const rows = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-tree-row]'))
    const index = rows.indexOf(event.currentTarget)

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      rows[Math.min(rows.length - 1, index + 1)]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      rows[Math.max(0, index - 1)]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      rows[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      rows[rows.length - 1]?.focus()
    } else if (event.key === 'ArrowRight') {
      if (isContainer && hasChildren) {
        event.preventDefault()
        if (collapsed) ctx.toggleCollapse(rowId)
        else if (entries[0]) focusByPath(rootEl, entries[0].path)
      }
    } else if (event.key === 'ArrowLeft') {
      if (isContainer && hasChildren && !collapsed) {
        event.preventDefault()
        ctx.toggleCollapse(rowId)
      } else if (path.length > 0) {
        event.preventDefault()
        focusByPath(rootEl, path.slice(0, -1))
      }
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (isContainer && hasChildren) {
        event.preventDefault()
        ctx.toggleCollapse(rowId)
      }
    } else if (event.key === 'F2' && canEditKey) {
      event.preventDefault()
      beginEditKey()
    }
  }

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : undefined,
    zIndex: isDragging ? 5 : undefined
  }

  return (
    <div ref={setNodeRef} style={style} className={`tree-node${isDragging ? ' is-dragging' : ''}`}>
      <div
        ref={rowRef}
        className={`tree-row${isMatch ? ' is-match' : ''}${isCurrent ? ' is-current-match' : ''}`}
        role="treeitem"
        aria-level={depth + 1}
        aria-expanded={isContainer && hasChildren ? expanded : undefined}
        tabIndex={0}
        data-tree-row=""
        data-tree-path={rowId}
        onKeyDown={onRowKeyDown}
        onContextMenu={(event) => {
          event.preventDefault()
          ctx.openMenu(path, event.clientX, event.clientY)
        }}
      >
        {!isRoot ? (
          <button
            type="button"
            className="tree-grip"
            {...attributes}
            {...listeners}
            aria-label={`${copy.dragHandle}: ${label}`}
            title={copy.dragHint}
          >
            <GripVertical size={14} aria-hidden="true" />
          </button>
        ) : (
          <span className="tree-grip-spacer" aria-hidden="true" />
        )}

        {isContainer && hasChildren ? (
          <button
            type="button"
            className="tree-collapse"
            aria-label={`${collapsed ? copy.expand : copy.collapse} ${label}`}
            onClick={(event) => {
              event.stopPropagation()
              ctx.toggleCollapse(rowId)
            }}
          >
            {collapsed ? (
              <ChevronRight size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className="tree-collapse-spacer" aria-hidden="true" />
        )}

        {canEditKey ? (
          editingKey ? (
            <input
              ref={keyInputRef}
              className={`tree-key-input${keyError ? ' is-invalid' : ''}`}
              aria-label={`${copy.keyLabel}: ${label}`}
              aria-invalid={keyError ? true : undefined}
              value={keyDraft}
              onChange={(event) => {
                setKeyDraft(event.target.value)
                setKeyError(null)
              }}
              onBlur={commitKey}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  commitKey()
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  cancelKey()
                }
              }}
              onClick={(event) => event.stopPropagation()}
            />
          ) : (
            <button
              type="button"
              className="tree-key-btn"
              title={copy.keyLabel}
              onClick={(event) => {
                event.stopPropagation()
                beginEditKey()
              }}
            >
              {String(labelKey)}
            </button>
          )
        ) : (
          <span className={`tree-key-static${isArrayItem ? ' is-index' : ''}`}>
            {isRoot ? copy.rootLabel : `[${String(labelKey)}]`}
          </span>
        )}

        <select
          className="tree-type-select"
          aria-label={`${copy.typeLabel} de ${label}`}
          value={editorTypeOf(value)}
          onChange={(event) => ctx.changeType(path, event.target.value as EditorValueType)}
        >
          {VALUE_TYPES.map((type) => (
            <option key={type} value={type}>
              {copy.types[type]}
            </option>
          ))}
        </select>

        <div className="tree-value-cell">
          <ValueEditor path={path} label={label} value={value} ctx={ctx} />
        </div>

        <IconButton
          label={`${copy.menuLabel} ${label}`}
          size="sm"
          className="tree-menu-btn"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            ctx.openMenu(path, rect.right, rect.bottom)
          }}
        >
          <MoreHorizontal size={16} aria-hidden="true" />
        </IconButton>
      </div>

      {keyError && editingKey ? (
        <p className="tree-key-error" role="alert">
          {keyError}
        </p>
      ) : null}

      {isContainer && (searchActive ? hasChildren : !hasChildren || !collapsed) ? (
        <div className="tree-children" role="group">
          {hasChildren ? (
            <SortableContext
              items={shownEntries.map((entry) => pathKey(entry.path))}
              strategy={verticalListSortingStrategy}
            >
              {shownEntries.map((entry) => (
                <TreeRow
                  key={pathKey(entry.path)}
                  path={entry.path}
                  labelKey={entry.key}
                  value={entry.value}
                  depth={depth + 1}
                  isArrayItem={isArray}
                  ctx={ctx}
                />
              ))}
            </SortableContext>
          ) : !searchActive ? (
            <p className="tree-empty">{isArray ? copy.emptyArray : copy.emptyObject}</p>
          ) : null}
          {hiddenCount > 0 ? (
            <button
              type="button"
              className="tree-add-inline tree-show-more"
              onClick={() => setVisibleCount((count) => count + TREE_CHILD_PAGE)}
            >
              {copy.showMore} ({hiddenCount})
            </button>
          ) : null}
          {!searchActive ? (
            <button
              type="button"
              className="tree-add-inline"
              onClick={() => ctx.addToContainer(path)}
            >
              <Plus size={13} aria-hidden="true" />
              {isArray ? actions.addItem : actions.addField}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

interface ValueEditorProps {
  path: Path
  label: string
  value: DataValue
  ctx: TreeRowContext
}

function ValueEditor({ path, label, value, ctx }: ValueEditorProps) {
  const [numberDraft, setNumberDraft] = useState(() =>
    typeof value === 'number' ? String(value) : ''
  )
  const [numberInvalid, setNumberInvalid] = useState(false)
  const numberRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (typeof value !== 'number') return
    if (document.activeElement !== numberRef.current) {
      setNumberDraft(String(value))
      setNumberInvalid(false)
    }
  }, [value])

  if (typeof value === 'number') {
    const commitNumber = () => {
      const trimmed = numberDraft.trim()
      const parsed = Number(trimmed)
      if (trimmed.length === 0 || !Number.isFinite(parsed)) {
        setNumberInvalid(true)
        return
      }
      setNumberInvalid(false)
      setNumberDraft(String(parsed))
      if (parsed !== value) ctx.setValue(path, parsed)
    }
    return (
      <span className="tree-number-wrap">
        <input
          ref={numberRef}
          className={`tree-value-input tree-number-input${numberInvalid ? ' is-invalid' : ''}`}
          aria-label={`${copy.valueLabel} de ${label}`}
          aria-invalid={numberInvalid || undefined}
          inputMode="decimal"
          value={numberDraft}
          onChange={(event) => {
            const next = event.target.value
            setNumberDraft(next)
            const trimmed = next.trim()
            if (trimmed.length === 0 || !Number.isFinite(Number(trimmed))) {
              setNumberInvalid(true)
              return
            }
            setNumberInvalid(false)
            const parsed = Number(trimmed)
            if (parsed !== value) ctx.setValue(path, parsed)
          }}
          onBlur={commitNumber}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              commitNumber()
            } else if (event.key === 'Escape') {
              event.preventDefault()
              setNumberDraft(String(value))
              setNumberInvalid(false)
            }
          }}
        />
        {numberInvalid ? (
          <span className="tree-value-error" role="alert">
            {copy.numberInvalid}
          </span>
        ) : null}
      </span>
    )
  }

  if (typeof value === 'string') {
    return (
      <input
        className="tree-value-input"
        aria-label={`${copy.valueLabel} de ${label}`}
        value={value}
        onChange={(event) => ctx.setValue(path, event.target.value)}
      />
    )
  }

  if (typeof value === 'boolean') {
    return (
      <select
        className="tree-value-select"
        aria-label={`${copy.valueLabel} de ${label}`}
        value={value ? 'true' : 'false'}
        onChange={(event) => ctx.setValue(path, event.target.value === 'true')}
      >
        <option value="true">{copy.boolTrue}</option>
        <option value="false">{copy.boolFalse}</option>
      </select>
    )
  }

  if (value === null) {
    return <span className="tree-null">null</span>
  }

  if (Array.isArray(value)) {
    return <span className="tree-summary">[{value.length}]</span>
  }

  return <span className="tree-summary">{`{${Object.keys(value).length}}`}</span>
}
