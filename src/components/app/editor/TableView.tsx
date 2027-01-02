import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Table2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { useToast } from '@/components/ui/Toast'
import { replaceTreeStrings, searchTree } from '@/domain/node/search'
import { removeAtPath, setAtPath } from '@/domain/node/tree-ops'
import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { useEditorStore } from '@/stores/editor'
import { deriveColumns, isTabularData } from './tree-utils'

interface TableViewProps {
  onSwitchToTree: () => void
}

const copy = es.app.editor.table
const searchCopy = es.app.editor.search
const TABLE_ROW_PAGE = 100

function compareCells(a: DataValue | undefined, b: DataValue | undefined): number {
  if (a === b) return 0
  if (a === null || a === undefined) return 1
  if (b === null || b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  }
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

function rowTemplate(columns: string[]): DataObject {
  if (columns.length === 0) return { [es.app.editor.tree.newKeyBase]: '' }
  const row: DataObject = {}
  for (const column of columns) row[column] = ''
  return row
}

export function TableView({ onSwitchToTree }: TableViewProps) {
  const node = useEditorStore((state) => state.node)
  const updateData = useEditorStore((state) => state.updateData)
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [visibleCount, setVisibleCount] = useState(TABLE_ROW_PAGE)
  const [sort, setSort] = useState<{ column: string; dir: 'asc' | 'desc' } | null>(null)
  const nodeId = node?.id

  useEffect(() => {
    setVisibleCount(TABLE_ROW_PAGE)
  }, [nodeId, searchQuery])

  useEffect(() => {
    setSort(null)
  }, [nodeId])

  if (!node) return null

  if (!isTabularData(node.data)) {
    return (
      <EmptyState
        icon={<Table2 size={20} aria-hidden="true" />}
        title={copy.emptyNotTabularTitle}
        text={copy.emptyNotTabularText}
        action={
          <Button variant="secondary" onClick={onSwitchToTree}>
            {es.app.editor.actions.switchToTree}
          </Button>
        }
      />
    )
  }

  const rows = node.data
  if (rows.length === 0) {
    const addFirst = () => {
      const result = setAtPath(node.data, [0], rowTemplate(deriveColumns(rows)))
      if (result.ok) updateData(result.value)
    }
    return (
      <EmptyState
        icon={<Table2 size={20} aria-hidden="true" />}
        title={copy.emptyArrayTitle}
        text={copy.emptyArrayText}
        action={
          <div className="ws-empty-actions">
            <Button icon={<Plus size={15} aria-hidden="true" />} onClick={addFirst}>
              {es.app.editor.actions.addFirstRow}
            </Button>
            <Button variant="ghost" onClick={onSwitchToTree}>
              {es.app.editor.actions.switchToTree}
            </Button>
          </div>
        }
      />
    )
  }

  const columns = deriveColumns(rows)
  const searchActive = searchQuery.trim().length > 0
  const matches = searchActive ? searchTree(node.data, searchQuery) : []
  const matchedRows = new Set<number>()
  for (const match of matches) {
    const rowIndex = match.path[0]
    if (typeof rowIndex === 'number') matchedRows.add(rowIndex)
  }
  const visibleRows = searchActive
    ? rows.map((row, index) => ({ row, index })).filter(({ index }) => matchedRows.has(index))
    : rows.map((row, index) => ({ row, index }))

  const sortedRows = sort
    ? [...visibleRows].sort((a, b) => {
        const result = compareCells(
          (a.row as DataObject)[sort.column],
          (b.row as DataObject)[sort.column]
        )
        return sort.dir === 'asc' ? result : -result
      })
    : visibleRows
  const shownRows = sortedRows.slice(0, visibleCount)
  const hiddenRows = sortedRows.length - shownRows.length

  const toggleSort = (column: string) => {
    setSort((current) => {
      if (!current || current.column !== column) return { column, dir: 'asc' }
      if (current.dir === 'asc') return { column, dir: 'desc' }
      return null
    })
  }

  const duplicateRow = (rowIndex: number) => {
    const next: DataValue[] = [
      ...rows.slice(0, rowIndex + 1),
      JSON.parse(JSON.stringify(rows[rowIndex])) as DataValue,
      ...rows.slice(rowIndex + 1)
    ]
    updateData(next)
  }

  const handleReplaceAll = () => {
    const result = replaceTreeStrings(node.data, searchQuery, replacement)
    if (result.count === 0) {
      toast(searchCopy.noMatches, { tone: 'warning' })
      return
    }
    updateData(result.data)
    toast(`${searchCopy.replaced}: ${result.count}`, { tone: 'success' })
  }

  const setCell = (rowIndex: number, column: string, value: DataValue) => {
    const path: Path = [rowIndex, column]
    const result = setAtPath(node.data, path, value)
    if (result.ok) updateData(result.value)
  }

  const addRow = () => {
    const result = setAtPath(node.data, [rows.length], rowTemplate(columns))
    if (result.ok) updateData(result.value)
  }

  const removeRow = (rowIndex: number) => {
    const result = removeAtPath(node.data, [rowIndex])
    if (result.ok) updateData(result.value)
  }

  return (
    <div className="ct-table-wrap">
      <div className="tree-toolbar ct-table-tools">
        <div className="tree-search" role="search">
          <input
            type="search"
            className="ui-input tree-search-input"
            aria-label={searchCopy.label}
            placeholder={searchCopy.placeholder}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
          {searchActive ? (
            <span className="tree-search-count" aria-live="polite">
              {matches.length === 0
                ? searchCopy.noMatches
                : `${matches.length} ${searchCopy.matches}`}
            </span>
          ) : null}
          <input
            className="ui-input tree-search-replace"
            aria-label={searchCopy.replacePlaceholder}
            placeholder={searchCopy.replacePlaceholder}
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
          />
          <button
            type="button"
            className="tree-tool-btn"
            disabled={!searchActive || matches.length === 0}
            onClick={handleReplaceAll}
          >
            {searchCopy.replaceAll}
          </button>
        </div>
      </div>
      {searchActive && visibleRows.length === 0 ? (
        <p className="tree-empty">{searchCopy.noMatches}</p>
      ) : null}
      <div className="ct-table-scroll">
        <table className="ct-table" aria-label={copy.ariaLabel}>
          <thead>
            <tr>
              <th scope="col" className="ct-table-index">
                #
              </th>
              {columns.map((column) => {
                const active = sort?.column === column
                return (
                  <th
                    key={column}
                    scope="col"
                    aria-sort={
                      active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                  >
                    <button
                      type="button"
                      className={`ct-sort-btn${active ? ' is-active' : ''}`}
                      aria-label={`${copy.sortBy} ${column} (${active && sort.dir === 'asc' ? copy.sortDesc : copy.sortAsc})`}
                      onClick={() => toggleSort(column)}
                    >
                      <span>{column}</span>
                      {active ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp size={12} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={12} aria-hidden="true" />
                        )
                      ) : null}
                    </button>
                  </th>
                )
              })}
              <th scope="col" className="ct-table-actions-head">
                <span className="sr-only">{es.app.editor.tree.actionsLabel}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shownRows.map(({ row, index: rowIndex }, position) => (
              <tr key={rowIndex}>
                <td className="ct-table-index">{position + 1}</td>
                {columns.map((column) => (
                  <td key={column}>
                    <TableCell
                      displayIndex={position}
                      column={column}
                      value={row[column] ?? ''}
                      hasValue={Object.prototype.hasOwnProperty.call(row, column)}
                      onChange={(value) => setCell(rowIndex, column, value)}
                      onSwitchToTree={onSwitchToTree}
                    />
                  </td>
                ))}
                <td className="ct-table-actions">
                  <IconButton
                    label={`${copy.duplicateRow} ${position + 1}`}
                    size="sm"
                    onClick={() => duplicateRow(rowIndex)}
                  >
                    <Copy size={14} aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={`${copy.deleteRow} ${position + 1}`}
                    size="sm"
                    variant="danger"
                    onClick={() => removeRow(rowIndex)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ct-table-foot">
        <Button
          variant="secondary"
          size="sm"
          icon={<Plus size={15} aria-hidden="true" />}
          onClick={addRow}
        >
          {es.app.editor.actions.addRow}
        </Button>
        {hiddenRows > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            className="ct-table-more"
            onClick={() => setVisibleCount((count) => count + TABLE_ROW_PAGE)}
          >
            {copy.showMore} ({hiddenRows})
          </Button>
        ) : null}
        <span className="ws-muted">
          {rows.length} {copy.rows}
        </span>
      </div>
    </div>
  )
}

interface TableCellProps {
  displayIndex: number
  column: string
  value: DataValue
  hasValue: boolean
  onChange: (value: DataValue) => void
  onSwitchToTree: () => void
}

function TableCell({
  displayIndex,
  column,
  value,
  hasValue,
  onChange,
  onSwitchToTree
}: TableCellProps) {
  const label = `${copy.cellAria} ${column} ${copy.rowLabel} ${displayIndex + 1}`
  const [draft, setDraft] = useState('')
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    if (typeof value === 'number') setDraft(String(value))
  }, [value])

  if (typeof value === 'number') {
    return (
      <div className="ct-cell-number">
        <input
          className={`ui-input ct-cell-input${invalid ? ' is-invalid' : ''}`}
          aria-label={label}
          aria-invalid={invalid || undefined}
          inputMode="decimal"
          value={draft}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            const trimmed = next.trim()
            const parsed = Number(trimmed)
            if (trimmed.length > 0 && Number.isFinite(parsed)) {
              setInvalid(false)
              onChange(parsed)
            } else {
              setInvalid(true)
            }
          }}
          onBlur={() => {
            if (invalid) {
              setDraft(String(value))
              setInvalid(false)
            }
          }}
        />
        {invalid ? <span className="ct-cell-error">{copy.numberInvalid}</span> : null}
      </div>
    )
  }

  if (typeof value === 'boolean') {
    return (
      <select
        className="ui-select ct-cell-input"
        aria-label={label}
        value={value ? 'true' : 'false'}
        onChange={(event) => onChange(event.target.value === 'true')}
      >
        <option value="true">{es.app.editor.tree.boolTrue}</option>
        <option value="false">{es.app.editor.tree.boolFalse}</option>
      </select>
    )
  }

  if (value === null) {
    return (
      <input
        className="ui-input ct-cell-input"
        aria-label={label}
        placeholder={copy.cellNull}
        value=""
        onChange={(event) => {
          const next = event.target.value
          onChange(next.length === 0 ? null : next)
        }}
      />
    )
  }

  if (typeof value === 'string') {
    return (
      <input
        className="ui-input ct-cell-input"
        aria-label={label}
        value={hasValue ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }

  const complex = Array.isArray(value)
    ? `${copy.cellArray} [${value.length}]`
    : `${copy.cellComplex} {${Object.keys(value).length}}`

  return (
    <button
      type="button"
      className="ct-cell-complex"
      aria-label={`${copy.editInTree}: ${label}`}
      title={copy.editInTree}
      onClick={onSwitchToTree}
    >
      {complex}
    </button>
  )
}
