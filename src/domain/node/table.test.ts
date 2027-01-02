import { describe, expect, it } from 'vitest'
import {
  coerceTableCell,
  fillDownTable,
  moveTableColumn,
  parseClipboardTable,
  pasteTableGrid,
  renameTableColumn,
  serializeTableTsv,
  tableColumns
} from './table'

describe('tabla tipo hoja de cálculo', () => {
  it('parsea TSV y CSV con comillas y saltos de línea', () => {
    expect(parseClipboardTable('a\tb\n1\t2\n')).toEqual([
      ['a', 'b'],
      ['1', '2']
    ])
    expect(parseClipboardTable('"a, b",c\n"x ""y""",z')).toEqual([
      ['a, b', 'c'],
      ['x "y"', 'z']
    ])
    expect(parseClipboardTable('"linea\nuno"\t2')).toEqual([['linea\nuno', '2']])
    expect(parseClipboardTable('   ')).toEqual([])
  })

  it('convierte valores de celda a tipos JSON-safe', () => {
    expect(coerceTableCell('42')).toBe(42)
    expect(coerceTableCell('-3.5')).toBe(-3.5)
    expect(coerceTableCell('true')).toBe(true)
    expect(coerceTableCell('false')).toBe(false)
    expect(coerceTableCell('null')).toBeNull()
    expect(coerceTableCell('Ana')).toBe('Ana')
    expect(coerceTableCell('{"a":1}')).toEqual({ a: 1 })
    expect(coerceTableCell('[1,2]')).toEqual([1, 2])
    expect(coerceTableCell('{"__proto__":1}')).toBe('{"__proto__":1}')
    expect(coerceTableCell('')).toBe('')
  })

  it('pega matrices ampliando columnas y filas', () => {
    const rows = [{ id: 1, nombre: 'Ana' }]
    const result = pasteTableGrid(rows, parseClipboardTable('10\tAna\t3\n11\tLuis\t4'))
    expect(result.columns).toEqual(['id', 'nombre', 'columna_1'])
    expect(result.addedColumns).toBe(1)
    expect(result.addedRows).toBe(1)
    expect(result.rows).toEqual([
      { id: 10, nombre: 'Ana', columna_1: 3 },
      { id: 11, nombre: 'Luis', columna_1: 4 }
    ])
    expect(rows).toEqual([{ id: 1, nombre: 'Ana' }])
  })

  it('pega desde una celda intermedia sin pisar las anteriores', () => {
    const rows = [
      { id: 1, nombre: 'Ana', extra: 'x' },
      { id: 2, nombre: 'Luis', extra: 'y' }
    ]
    const result = pasteTableGrid(rows, [['Z']], 1, 1)
    expect(result.rows).toEqual([
      { id: 1, nombre: 'Ana', extra: 'x' },
      { id: 2, nombre: 'Z', extra: 'y' }
    ])
  })

  it('renombra columnas con validación y conserva el orden', () => {
    const rows = [{ id: 1, nombre: 'Ana' }]
    const renamed = renameTableColumn(rows, 'nombre', 'cliente')
    expect(renamed.ok).toBe(true)
    if (!renamed.ok) return
    expect(Object.keys(renamed.value[0] as object)).toEqual(['id', 'cliente'])
    expect(renameTableColumn(rows, 'nombre', '  ').ok).toBe(false)
    expect(renameTableColumn(rows, 'nombre', 'id')).toEqual({ ok: false, error: 'duplicate' })
    expect(renameTableColumn(rows, 'nombre', '__proto__')).toEqual({
      ok: false,
      error: 'invalid'
    })
    expect(renameTableColumn(rows, 'nombre', 'nombre').ok).toBe(true)
  })

  it('mueve columnas a izquierda y derecha manteniendo valores', () => {
    const rows = [{ id: 1, nombre: 'Ana', activo: true }]
    expect(tableColumns(moveTableColumn(rows, 'nombre', 'left'))).toEqual([
      'nombre',
      'id',
      'activo'
    ])
    expect(tableColumns(moveTableColumn(rows, 'nombre', 'right'))).toEqual([
      'id',
      'activo',
      'nombre'
    ])
    expect(moveTableColumn(rows, 'id', 'left')).toEqual(rows)
    expect(moveTableColumn(rows, 'no-existe', 'right')).toEqual(rows)
  })

  it('rellena hacia abajo desde la fila anterior y serializa TSV', () => {
    const rows = [
      { id: 1, nombre: 'Ana' },
      { id: 2, nombre: '' },
      { id: 3, nombre: '' }
    ]
    const filled = fillDownTable(rows, 1, 'nombre')
    expect((filled[1] as { nombre: string }).nombre).toBe('Ana')
    expect((filled[2] as { nombre: string }).nombre).toBe('')
    expect(fillDownTable(rows, 0, 'nombre')).toEqual(rows)
    expect(
      serializeTableTsv([
        { id: 1, nombre: 'A\tB' },
        { id: 2, nombre: null }
      ])
    ).toBe('id\tnombre\n1\t"A\tB"\n2\t')
  })
})
