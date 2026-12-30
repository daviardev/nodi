import { describe, expect, it } from 'vitest'
import { replaceTreeStrings, searchMatchKeys, searchTree, searchVisibleKeys } from './search'
import { diffTrees } from './diff'

const data = {
  cliente: { nombre: 'Ana', activo: true, nota: 'Cliente vip' },
  pedidos: [
    { id: 1, estado: 'enviado' },
    { id: 2, estado: 'pendiente' }
  ]
}

describe('búsqueda en el árbol', () => {
  it('encuentra claves y valores escalares sin distinguir mayúsculas', () => {
    const matches = searchTree(data, 'ANA')
    expect(matches).toContainEqual({ path: ['cliente', 'nombre'], kind: 'value', text: 'Ana' })
    const keys = searchTree(data, 'estado')
    expect(keys).toHaveLength(2)
    expect(keys.every((match) => match.kind === 'key')).toBe(true)
    expect(searchTree(data, 'true').some((match) => match.kind === 'value')).toBe(true)
    expect(searchTree(data, '   ')).toEqual([])
  })

  it('calcula coincidencias y ancestros visibles', () => {
    const matches = searchTree(data, 'pendiente')
    expect(matches).toHaveLength(1)
    const visible = searchVisibleKeys(matches)
    expect(visible.has(JSON.stringify([]))).toBe(true)
    expect(visible.has(JSON.stringify(['pedidos']))).toBe(true)
    expect(visible.has(JSON.stringify(['pedidos', 1]))).toBe(true)
    expect(visible.has(JSON.stringify(['pedidos', 1, 'estado']))).toBe(true)
    expect(visible.has(JSON.stringify(['cliente']))).toBe(false)
    expect(searchMatchKeys(matches).has(JSON.stringify(['pedidos', 1, 'estado']))).toBe(true)
  })

  it('busca en raíz primitiva', () => {
    expect(searchTree('hola mundo', 'mundo')).toEqual([
      { path: [], kind: 'value', text: 'hola mundo' }
    ])
  })
})

describe('reemplazo en valores de texto', () => {
  it('reemplaza todas las apariciones sin mutar la entrada ni tocar claves', () => {
    const original = structuredClone(data)
    const result = replaceTreeStrings(data, 'ana', 'Elena')
    expect(result.count).toBe(1)
    expect((result.data as typeof data).cliente.nombre).toBe('Elena')
    expect(data).toEqual(original)
    expect(Object.keys(result.data as object)).toEqual(Object.keys(data))
  })

  it('reemplaza múltiples ocurrencias y devuelve el mismo árbol si no hay cambios', () => {
    const source = { a: 'uno dos uno', b: ['uno', 'tres', { c: 'uno' }] }
    const result = replaceTreeStrings(source, 'uno', 'X')
    expect(result.count).toBe(4)
    expect(result.data).toEqual({ a: 'X dos X', b: ['X', 'tres', { c: 'X' }] })
    const unchanged = replaceTreeStrings(source, 'zzz', 'X')
    expect(unchanged.count).toBe(0)
    expect(unchanged.data).toBe(source)
    expect(replaceTreeStrings(source, '  ', 'X').count).toBe(0)
  })
})

describe('diff de árboles', () => {
  it('detecta claves añadidas, eliminadas y cambiadas', () => {
    const before = { a: 1, b: { x: 'hola' }, c: [1, 2] }
    const after = { a: 2, b: { x: 'hola', y: true }, c: [1] }
    const diff = diffTrees(before, after)
    expect(diff).toContainEqual({ path: ['a'], kind: 'changed', before: 1, after: 2 })
    expect(diff).toContainEqual({ path: ['b', 'y'], kind: 'added', after: true })
    expect(diff).toContainEqual({ path: ['c', 1], kind: 'removed', before: 2 })
    expect(diff).toHaveLength(3)
    expect(diffTrees(before, before)).toEqual([])
  })

  it('detecta cambios de tipo en la raíz', () => {
    expect(diffTrees([1], { 0: 1 })).toEqual([
      { path: [], kind: 'changed', before: [1], after: { 0: 1 } }
    ])
  })
})
