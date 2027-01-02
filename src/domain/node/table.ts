import { validateTree } from './tree-ops'
import type { DataObject, DataValue } from './types'

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export type TableColumnsResult<T> =
  { ok: true; value: T } | { ok: false; error: 'empty' | 'duplicate' | 'invalid' }

/** Todas las claves presentes en las filas, en orden de aparición. */
export function tableColumns(rows: readonly DataObject[]): string[] {
  const seen = new Set<string>()
  const columns: string[] = []
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key)
        columns.push(key)
      }
    }
  }
  return columns
}

/** Detecta el separador más probable (tabulador si existe, si no coma). */
function detectDelimiter(text: string): '\t' | ',' {
  return text.includes('\t') ? '\t' : ','
}

/** Parsea texto TSV/CSV pegado desde una hoja de cálculo, respetando comillas. */
export function parseClipboardTable(text: string): string[][] {
  if (text.trim().length === 0) return []
  const trimmed = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n+$/, '')
  const delimiter = detectDelimiter(trimmed)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  const pushCell = () => {
    row.push(cell)
    cell = ''
  }
  const pushRow = () => {
    pushCell()
    rows.push(row)
    row = []
  }

  for (let index = 0; index < trimmed.length; index += 1) {
    const char = trimmed[index]
    if (quoted) {
      if (char === '"') {
        if (trimmed[index + 1] === '"') {
          cell += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"' && cell.length === 0) {
      quoted = true
    } else if (char === delimiter) {
      pushCell()
    } else if (char === '\n') {
      pushRow()
    } else {
      cell += char
    }
  }
  if (cell.length > 0 || row.length > 0) pushRow()
  return rows.filter((line) => line.some((value) => value.length > 0) || line.length > 1)
}

/** Convierte una celda de texto a un valor JSON-safe (número, booleano, null, JSON o texto). */
export function coerceTableCell(raw: string): DataValue {
  const trimmed = raw.trim()
  if (trimmed.length === 0) return ''
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  if (trimmed === 'null') return null
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const number = Number(trimmed)
    if (Number.isFinite(number)) return number
  }
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      const checked = validateTree(parsed)
      if (checked.ok) return checked.value
    } catch {
      // se conserva como texto
    }
  }
  return raw
}

function nextColumnName(taken: Set<string>, counter: number): { name: string; counter: number } {
  let index = counter
  let candidate = `columna_${index}`
  while (taken.has(candidate)) {
    index += 1
    candidate = `columna_${index}`
  }
  taken.add(candidate)
  return { name: candidate, counter: index + 1 }
}

export interface PasteTableResult {
  rows: DataObject[]
  columns: string[]
  addedColumns: number
  addedRows: number
}

/** Aplica una matriz de texto pegado sobre una tabla, ampliando filas/columnas si hace falta. */
export function pasteTableGrid(
  rows: readonly DataObject[],
  grid: readonly string[][],
  startRow = 0,
  startColumnIndex = 0
): PasteTableResult {
  const columns = tableColumns(rows)
  const taken = new Set(columns)
  const width = grid.reduce((max, line) => Math.max(max, line.length), 0)
  const needed = Math.max(0, startColumnIndex + width - columns.length)
  let counter = 1
  let addedColumns = 0
  for (let index = 0; index < needed; index += 1) {
    const next = nextColumnName(taken, counter)
    counter = next.counter
    columns.push(next.name)
    addedColumns += 1
  }

  const nextRows: DataObject[] = rows.map((row) => ({ ...row }))
  for (const row of nextRows) {
    for (const column of columns) {
      if (!Object.prototype.hasOwnProperty.call(row, column)) row[column] = ''
    }
  }
  let addedRows = 0
  const requiredRows = startRow + grid.length
  while (nextRows.length < requiredRows) {
    const row: DataObject = {}
    for (const column of columns) row[column] = ''
    nextRows.push(row)
    addedRows += 1
  }

  grid.forEach((line, rowOffset) => {
    const targetRow = nextRows[startRow + rowOffset]
    if (!targetRow) return
    line.forEach((raw, cellOffset) => {
      const column = columns[startColumnIndex + cellOffset]
      if (!column) return
      targetRow[column] = coerceTableCell(raw)
    })
  })

  return { rows: nextRows, columns, addedColumns, addedRows }
}

export function renameTableColumn(
  rows: readonly DataObject[],
  oldName: string,
  nextName: string
): TableColumnsResult<DataObject[]> {
  const name = nextName.trim()
  if (name.length === 0) return { ok: false, error: 'empty' }
  if (FORBIDDEN_KEYS.has(name)) return { ok: false, error: 'invalid' }
  if (name === oldName) return { ok: true, value: rows.map((row) => ({ ...row })) }
  if (tableColumns(rows).includes(name)) return { ok: false, error: 'duplicate' }
  const next = rows.map((row) => {
    const copy: DataObject = {}
    for (const key of Object.keys(row)) {
      copy[key === oldName ? name : key] = row[key] as DataValue
    }
    return copy
  })
  const checked = validateTree(next)
  if (!checked.ok) return { ok: false, error: 'invalid' }
  return { ok: true, value: next }
}

export function moveTableColumn(
  rows: readonly DataObject[],
  column: string,
  direction: 'left' | 'right'
): DataObject[] {
  const columns = tableColumns(rows)
  const index = columns.indexOf(column)
  if (index === -1) return rows.map((row) => ({ ...row }))
  const target = direction === 'left' ? index - 1 : index + 1
  if (target < 0 || target >= columns.length) return rows.map((row) => ({ ...row }))
  const order = [...columns]
  ;[order[index], order[target]] = [order[target] as string, order[index] as string]
  return rows.map((row) => {
    const copy: DataObject = {}
    for (const key of order) {
      if (Object.prototype.hasOwnProperty.call(row, key)) copy[key] = row[key] as DataValue
    }
    for (const key of Object.keys(row)) {
      if (!Object.prototype.hasOwnProperty.call(copy, key)) copy[key] = row[key] as DataValue
    }
    return copy
  })
}

/** Copia el valor de la fila anterior sobre la celda indicada (rellenar hacia abajo). */
export function fillDownTable(
  rows: readonly DataObject[],
  rowIndex: number,
  column: string
): DataObject[] {
  if (rowIndex <= 0 || rowIndex >= rows.length) return rows.map((row) => ({ ...row }))
  const source = rows[rowIndex - 1] as DataObject
  if (!Object.prototype.hasOwnProperty.call(source, column)) {
    return rows.map((row) => ({ ...row }))
  }
  const value = source[column]
  if (value === undefined) return rows.map((row) => ({ ...row }))
  const next = rows.map((row) => ({ ...row }))
  ;(next[rowIndex] as DataObject)[column] = JSON.parse(JSON.stringify(value)) as DataValue
  return next
}

/** Serializa la tabla a TSV (cabecera + filas) para copiar a una hoja de cálculo. */
export function serializeTableTsv(rows: readonly DataObject[]): string {
  const columns = tableColumns(rows)
  const escape = (value: string): string =>
    /[\t\n"]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
  const text = (value: DataValue | undefined): string => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }
  const lines = [columns.map(escape).join('\t')]
  for (const row of rows) {
    lines.push(columns.map((column) => escape(text(row[column]))).join('\t'))
  }
  return lines.join('\n')
}
