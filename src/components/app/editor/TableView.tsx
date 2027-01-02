import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type PointerEvent
} from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardPaste,
  Copy,
  Pencil,
  Plus,
  Table2,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import {
  moveTableColumn,
  parseClipboardTable,
  pasteTableGrid,
  renameTableColumn,
  serializeTableTsv
} from '@/domain/node/table'
import { replaceTreeStrings, searchTree } from '@/domain/node/search'
import { removeAtPath, setAtPath, validateTree } from '@/domain/node/tree-ops'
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
  const [focusedCell, setFocusedCell] = useState<{ rowIndex: number; column: string } | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [columnTarget, setColumnTarget] = useState<string | null>(null)
  const [columnDraft, setColumnDraft] = useState('')
  const [columnError, setColumnError] = useState<string | null>(null)
  const [colWidths, setColWidths] = useState<Record<string, number>>({})
  const [resizing, setResizing] = useState(false)
  const resizeRef = useRef<{ column: string; startX: number; startWidth: number } | null>(null)
  const nodeId = node?.id

  useEffect(() => {
    setVisibleCount(TABLE_ROW_PAGE)
  }, [nodeId, searchQuery])

  useEffect(() => {
    setSort(null)
    setFocusedCell(null)
    setColumnTarget(null)
    setPasteOpen(false)
    setColWidths({})
  }, [nodeId])

  useEffect(() => {
    if (!resizing) return
    const onMove = (event: globalThis.PointerEvent) => {
      const info = resizeRef.current
      if (!info) return
      const next = Math.max(80, Math.min(520, info.startWidth + event.clientX - info.startX))
      setColWidths((previous) => ({ ...previous, [info.column]: Math.round(next) }))
    }
    const onUp = () => {
      resizeRef.current = null
      setResizing(false)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [resizing])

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
  const columns = deriveColumns(rows)

  const openPasteDialog = () => {
    setPasteText('')
    setPasteError(null)
    setPasteOpen(true)
  }

  const applyPaste = (text: string, startRow = 0, startColumnIndex = 0): boolean => {
    const grid = parseClipboardTable(text)
    if (grid.length === 0) {
      setPasteError(copy.pasteEmpty)
      return false
    }
    const result = pasteTableGrid(rows, grid, startRow, startColumnIndex)
    const checked = validateTree(result.rows)
    if (!checked.ok || !Array.isArray(checked.value)) {
      setPasteError(es.app.editor.actions.pasteInvalid)
      return false
    }
    updateData(checked.value)
    setSort(null)
    setPasteError(null)
    toast(copy.pasted.replace('{rows}', String(grid.length)), { tone: 'success' })
    return true
  }

  const applyPasteFromDialog = () => {
    if (applyPaste(pasteText)) setPasteOpen(false)
  }

  const pasteDialog = (
    <Dialog
      open={pasteOpen}
      onClose={() => setPasteOpen(false)}
      title={copy.pasteTitle}
      description={copy.pasteDescription}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={() => setPasteOpen(false)}>
            {es.common.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={applyPasteFromDialog}
            disabled={pasteText.trim().length === 0}
          >
            {copy.pasteApply}
          </Button>
        </>
      }
    >
      <textarea
        className="ui-input ct-paste-area"
        aria-label={copy.pasteTitle}
        placeholder={copy.pastePlaceholder}
        value={pasteText}
        onChange={(event) => {
          setPasteText(event.target.value)
          setPasteError(null)
        }}
        rows={8}
        spellCheck={false}
      />
      {pasteError ? (
        <p className="ui-field__error" role="alert">
          {pasteError}
        </p>
      ) : null}
    </Dialog>
  )

  if (rows.length === 0) {
    const addFirst = () => {
      const result = setAtPath(node.data, [0], rowTemplate(columns))
      if (result.ok) updateData(result.value)
    }
    return (
      <div className="ct-table-wrap">
        <EmptyState
          icon={<Table2 size={20} aria-hidden="true" />}
          title={copy.emptyArrayTitle}
          text={copy.emptyArrayText}
          action={
            <div className="ws-empty-actions">
              <Button icon={<Plus size={15} aria-hidden="true" />} onClick={addFirst}>
                {es.app.editor.actions.addFirstRow}
              </Button>
              <Button
                variant="secondary"
                icon={<ClipboardPaste size={15} aria-hidden="true" />}
                onClick={openPasteDialog}
              >
                {copy.pasteButton}
              </Button>
              <Button variant="ghost" onClick={onSwitchToTree}>
                {es.app.editor.actions.switchToTree}
              </Button>
            </div>
          }
        />
        {pasteDialog}
      </div>
    )
  }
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

  const focusCell = (displayRow: number, column: string) => {
    window.requestAnimationFrame(() => {
      const cells = Array.from(
        document.querySelectorAll<HTMLElement>('.ct-table tbody td[data-cell-row]')
      )
      const target = cells.find(
        (cell) => cell.dataset.cellRow === String(displayRow) && cell.dataset.cellCol === column
      )
      target?.querySelector<HTMLElement>('input, select, button')?.focus()
    })
  }

  const handleCellKeyDown = (
    event: KeyboardEvent<HTMLTableCellElement>,
    position: number,
    rowIndex: number,
    column: string
  ) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    const mod = event.metaKey || event.ctrlKey
    if (target instanceof HTMLInputElement && mod && event.key.toLowerCase() === 'd') {
      event.preventDefault()
      if (position > 0) {
        const previous = shownRows[position - 1]
        if (!previous) return
        const previousRow = rows[previous.index] as DataObject | undefined
        if (previousRow && Object.prototype.hasOwnProperty.call(previousRow, column)) {
          const value = JSON.parse(JSON.stringify(previousRow[column])) as DataValue
          setCell(rowIndex, column, value)
          toast(copy.fillDownDone, { tone: 'success' })
        }
      }
      return
    }
    if (event.key === 'Enter' && target instanceof HTMLInputElement) {
      event.preventDefault()
      const nextPosition = position + (event.shiftKey ? -1 : 1)
      if (nextPosition >= 0 && nextPosition < shownRows.length) {
        focusCell(nextPosition, column)
        return
      }
      if (!event.shiftKey && !searchActive && !sort && position === shownRows.length - 1) {
        addRow()
        const nextRow = shownRows.length
        window.requestAnimationFrame(() => focusCell(nextRow, column))
      }
      return
    }
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      const nextPosition = position + (event.key === 'ArrowUp' ? -1 : 1)
      if (nextPosition >= 0 && nextPosition < shownRows.length) {
        focusCell(nextPosition, column)
      }
      return
    }
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault()
      const columnIndex = columns.indexOf(column)
      const nextIndex = columnIndex + (event.key === 'ArrowLeft' ? -1 : 1)
      const nextColumn = columns[nextIndex]
      if (nextColumn) focusCell(position, nextColumn)
    }
  }

  const handlePasteEvent = (event: ClipboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('.tree-toolbar, .ui-dialog')) return
    const text = event.clipboardData.getData('text/plain')
    if (!text.includes('\t') && !text.includes('\n')) return
    event.preventDefault()
    const startColumnIndex = focusedCell ? Math.max(0, columns.indexOf(focusedCell.column)) : 0
    const startRow = focusedCell ? Math.min(focusedCell.rowIndex, rows.length) : 0
    applyPaste(text, startRow, startColumnIndex)
  }

  const handleCopyTable = async () => {
    try {
      await navigator.clipboard.writeText(
        serializeTableTsv(sortedRows.map(({ row }) => row as DataObject))
      )
      toast(copy.copied, { tone: 'success' })
    } catch {
      toast(copy.copyError, { tone: 'error' })
    }
  }

  const openColumnDialog = (column: string) => {
    setColumnTarget(column)
    setColumnDraft(column)
    setColumnError(null)
  }

  const handleRenameColumn = () => {
    if (!columnTarget) return
    const result = renameTableColumn(rows, columnTarget, columnDraft)
    if (!result.ok) {
      setColumnError(
        result.error === 'empty'
          ? copy.columnEmpty
          : result.error === 'duplicate'
            ? copy.columnDuplicate
            : copy.columnInvalid
      )
      return
    }
    const nextName = columnDraft.trim()
    updateData(result.value)
    if (sort?.column === columnTarget) setSort({ ...sort, column: nextName })
    if (focusedCell?.column === columnTarget) setFocusedCell({ ...focusedCell, column: nextName })
    setColumnTarget(null)
    setColumnError(null)
    toast(copy.columnRenamed, { tone: 'success' })
  }

  const handleMoveColumn = (direction: 'left' | 'right') => {
    if (!columnTarget) return
    updateData(moveTableColumn(rows, columnTarget, direction))
    toast(copy.columnMoved, { tone: 'success' })
  }

  const startResize = (event: PointerEvent<HTMLSpanElement>, column: string) => {
    event.preventDefault()
    event.stopPropagation()
    const header = event.currentTarget.closest('th')
    const startWidth = header?.getBoundingClientRect().width ?? 160
    resizeRef.current = { column, startX: event.clientX, startWidth }
    setResizing(true)
  }

  const columnIndex = columnTarget ? columns.indexOf(columnTarget) : -1

  return (
    <div className="ct-table-wrap" onPaste={handlePasteEvent}>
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
        <div className="ct-table-extra-actions">
          <button type="button" className="tree-tool-btn" onClick={openPasteDialog}>
            <ClipboardPaste size={13} aria-hidden="true" />
            {copy.pasteButton}
          </button>
          <button type="button" className="tree-tool-btn" onClick={() => void handleCopyTable()}>
            <Copy size={13} aria-hidden="true" />
            {copy.copyButton}
          </button>
        </div>
      </div>
      {searchActive && visibleRows.length === 0 ? (
        <p className="tree-empty">{searchCopy.noMatches}</p>
      ) : null}
      <div className="ct-table-scroll">
        <table className="ct-table" aria-label={copy.ariaLabel}>
          <colgroup>
            <col className="ct-col-index" />
            {columns.map((column) => (
              <col
                key={column}
                style={colWidths[column] ? { width: `${colWidths[column]}px` } : undefined}
              />
            ))}
            <col className="ct-col-actions" />
          </colgroup>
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
                    <div className="ct-th-head">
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
                      <IconButton
                        label={`${copy.editColumn}: ${column}`}
                        size="sm"
                        onClick={() => openColumnDialog(column)}
                      >
                        <Pencil size={12} aria-hidden="true" />
                      </IconButton>
                    </div>
                    <span
                      className="ct-col-resize"
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`${copy.resizeColumn}: ${column}`}
                      title={copy.resizeColumn}
                      onPointerDown={(event) => startResize(event, column)}
                    />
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
                  <td
                    key={column}
                    data-cell-row={position}
                    data-cell-col={column}
                    onFocus={() => setFocusedCell({ rowIndex, column })}
                    onKeyDown={(event) => handleCellKeyDown(event, position, rowIndex, column)}
                  >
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
        <p className="ct-table-hint">{copy.keyboardHint}</p>
      </div>
      {pasteDialog}
      <Dialog
        open={columnTarget !== null}
        onClose={() => setColumnTarget(null)}
        title={copy.columnDialogTitle}
        size="sm"
        className="ct-column-dialog"
        footer={
          <>
            <Button variant="ghost" onClick={() => setColumnTarget(null)}>
              {es.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleRenameColumn}>
              {copy.columnSave}
            </Button>
          </>
        }
      >
        <Input
          label={copy.columnNameLabel}
          value={columnDraft}
          onChange={(event) => {
            setColumnDraft(event.target.value)
            setColumnError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              handleRenameColumn()
            }
          }}
          error={columnError ?? undefined}
        />
        <div className="ct-column-moves">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowLeft size={14} aria-hidden="true" />}
            disabled={columnIndex <= 0}
            onClick={() => handleMoveColumn('left')}
          >
            {copy.moveLeft}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowRight size={14} aria-hidden="true" />}
            disabled={columnIndex < 0 || columnIndex >= columns.length - 1}
            onClick={() => handleMoveColumn('right')}
          >
            {copy.moveRight}
          </Button>
        </div>
      </Dialog>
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
