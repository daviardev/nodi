import type { DataValue, Path } from './types'
import { isDataObject } from './value'

export type TreeDiffKind = 'added' | 'removed' | 'changed'

export interface TreeDiffEntry {
  path: Path
  kind: TreeDiffKind
  before?: DataValue
  after?: DataValue
}

export const TREE_DIFF_LIMIT = 200

function sameScalar(a: DataValue, b: DataValue): boolean {
  if (typeof a !== typeof b) return false
  if (typeof a === 'number' && typeof b === 'number') {
    return Object.is(a, b) || a === b
  }
  return a === b
}

function walk(before: DataValue, after: DataValue, path: Path, out: TreeDiffEntry[]): void {
  if (out.length >= TREE_DIFF_LIMIT) return
  if (sameScalar(before, after)) return

  if (Array.isArray(before) && Array.isArray(after)) {
    const length = Math.max(before.length, after.length)
    for (let index = 0; index < length; index += 1) {
      if (out.length >= TREE_DIFF_LIMIT) return
      const childPath: Path = [...path, index]
      if (index >= before.length) {
        out.push({ path: childPath, kind: 'added', after: after[index] })
      } else if (index >= after.length) {
        out.push({ path: childPath, kind: 'removed', before: before[index] })
      } else {
        walk(before[index] as DataValue, after[index] as DataValue, childPath, out)
      }
    }
    return
  }

  if (isDataObject(before) && isDataObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      if (out.length >= TREE_DIFF_LIMIT) return
      const childPath: Path = [...path, key]
      const hasBefore = Object.prototype.hasOwnProperty.call(before, key)
      const hasAfter = Object.prototype.hasOwnProperty.call(after, key)
      if (!hasBefore) {
        out.push({ path: childPath, kind: 'added', after: after[key] })
      } else if (!hasAfter) {
        out.push({ path: childPath, kind: 'removed', before: before[key] })
      } else {
        walk(before[key] as DataValue, after[key] as DataValue, childPath, out)
      }
    }
    return
  }

  out.push({ path, kind: 'changed', before, after })
}

/** Compara dos árboles y devuelve los cambios de forma determinista. */
export function diffTrees(before: DataValue, after: DataValue): TreeDiffEntry[] {
  const out: TreeDiffEntry[] = []
  walk(before, after, [], out)
  return out
}
