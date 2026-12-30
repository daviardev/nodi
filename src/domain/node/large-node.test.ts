import { describe, expect, it } from 'vitest'
import { searchTree, replaceTreeStrings, searchVisibleKeys } from './search'
import { diffTrees } from './diff'
import { validateTree } from './tree-ops'
import type { DataValue } from './types'

describe('nodos grandes: rendimiento razonable', () => {
  it('busca, reemplaza y valida miles de registros sin bloquearse', () => {
    const rows = Array.from({ length: 4000 }, (_, index) => ({
      id: index + 1,
      nombre: `Pokemon ${index + 1}`,
      tipo: index % 2 === 0 ? 'eléctrico' : 'fuego',
      activo: index % 3 === 0
    }))
    const data: DataValue = rows

    const started = performance.now()
    const matches = searchTree(data, 'pokemon 3999')
    expect(matches.length).toBeGreaterThan(0)
    expect(searchVisibleKeys(matches).size).toBeGreaterThan(0)
    const replaced = replaceTreeStrings(data, 'Pokemon', 'Entrenador')
    expect(replaced.count).toBe(4000)
    const validated = validateTree(replaced.data)
    expect(validated.ok).toBe(true)
    const diff = diffTrees(rows.slice(0, 100) as DataValue, replaced.data)
    expect(Array.isArray(diff)).toBe(true)
    const elapsed = performance.now() - started
    // Margen amplio para CI y máquinas lentas; detecta regresiones graves.
    expect(elapsed).toBeLessThan(3000)
  })
})
