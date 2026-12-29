import { FlowRuntimeError, FLOW_ERROR_CODES } from '@/domain/flows/errors'
import { compareFieldValue, compareValues } from '@/domain/flows/expressions'
import type { DataStore } from '@/domain/flows/types'
import { getAtPath, setAtPath, validateTree } from '@/domain/node/tree-ops'
import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { deepCloneValue, isDataObject } from '@/domain/node/value'

function toDataObject(value: unknown, field: string): DataObject {
  const validated = validateTree(value)
  if (!validated.ok) {
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidInput,
      `${field}: ${validated.error.message}`
    )
  }
  if (!isDataObject(validated.value)) {
    throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidInput, `${field} debe ser un objeto.`)
  }
  return validated.value
}

function sameIdValue(existing: unknown, wanted: unknown): boolean {
  if (Object.is(existing, wanted)) return true
  if (existing === null || existing === undefined || wanted === null || wanted === undefined) {
    return false
  }
  const primitive = (value: unknown): value is string | number | boolean =>
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
  if (primitive(existing) && primitive(wanted)) return String(existing) === String(wanted)
  return false
}

function fieldValue(item: unknown, field: string): unknown {
  if (isDataObject(item as DataValue)) {
    const record = item as Record<string, unknown>
    return Object.prototype.hasOwnProperty.call(record, field) ? record[field] : undefined
  }
  return undefined
}

function matchesReadFilter(
  item: unknown,
  filter: { field: string; op: import('@/domain/flows/types').FilterOp; value?: unknown }
): boolean {
  if (filter.op === 'eq' || filter.op === 'neq') {
    const actual = fieldValue(item, filter.field)
    const primitive = (value: unknown): value is string | number | boolean =>
      typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    const equal =
      primitive(actual) && primitive(filter.value)
        ? String(actual) === String(filter.value)
        : compareValues(actual, 'eq', filter.value)
    return filter.op === 'eq' ? equal : !equal
  }
  return compareFieldValue(item, filter.field, filter.op, filter.value)
}

function compareSortValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a === b) return 0
  if (a === undefined || a === null) return -1
  if (b === undefined || b === null) return 1
  const aText = typeof a === 'string' ? a : JSON.stringify(a)
  const bText = typeof b === 'string' ? b : JSON.stringify(b)
  if (aText === bText) return 0
  return aText < bText ? -1 : 1
}

export interface MemoryDataStoreOptions {
  newId?: () => string
}

/**
 * DataStore en memoria para el sandbox de los flujos. Las mutaciones solo
 * afectan a esta copia; nunca al almacenamiento real del usuario.
 */
export class MemoryDataStore implements DataStore {
  private readonly nodes = new Map<string, DataValue>()
  private readonly newId: () => string

  constructor(
    initial: Record<string, DataValue> | Map<string, DataValue> = {},
    options: MemoryDataStoreOptions = {}
  ) {
    const entries = initial instanceof Map ? [...initial.entries()] : Object.entries(initial)
    for (const [id, data] of entries) {
      this.nodes.set(id, deepCloneValue(data))
    }
    this.newId =
      options.newId ??
      (() => {
        if (typeof globalThis.crypto?.randomUUID === 'function') {
          return globalThis.crypto.randomUUID()
        }
        return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
      })
  }

  private getNode(nodeId: string): DataValue {
    if (!this.nodes.has(nodeId)) {
      throw new FlowRuntimeError(FLOW_ERROR_CODES.notFound, `No existe el nodo «${nodeId}».`)
    }
    return this.nodes.get(nodeId) as DataValue
  }

  private getAt(nodeId: string, path?: Path): DataValue {
    const root = this.getNode(nodeId)
    if (!path || path.length === 0) return root
    const result = getAtPath(root, path)
    if (!result.ok) {
      throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidTarget, result.error.message)
    }
    return result.value
  }

  private writeAt(nodeId: string, path: Path | undefined, value: DataValue): void {
    const root = this.getNode(nodeId)
    const targetPath = path ?? []
    const result = setAtPath(root, targetPath, value)
    if (!result.ok) {
      throw new FlowRuntimeError(FLOW_ERROR_CODES.invalidTarget, result.error.message)
    }
    this.nodes.set(nodeId, result.value)
  }

  async read(input: {
    nodeId: string
    path?: Path
    filter?: { field: string; op: import('@/domain/flows/types').FilterOp; value?: unknown }
    sort?: { field: string; dir: 'asc' | 'desc' }
    limit?: number
    offset?: number
  }): Promise<DataValue> {
    const target = this.getAt(input.nodeId, input.path)
    const needsArray =
      input.filter !== undefined ||
      input.sort !== undefined ||
      input.limit !== undefined ||
      input.offset !== undefined

    if (!Array.isArray(target)) {
      if (needsArray) {
        throw new FlowRuntimeError(
          FLOW_ERROR_CODES.invalidArray,
          'data.read necesita un arreglo para filtrar, ordenar o paginar.'
        )
      }
      return deepCloneValue(target)
    }

    let items: DataValue[] = [...target]
    if (input.filter) {
      const filter = input.filter
      items = items.filter((item) => matchesReadFilter(item, filter))
    }
    if (input.sort) {
      const { field, dir } = input.sort
      const modifier = dir === 'desc' ? -1 : 1
      items = [...items].sort(
        (a, b) => compareSortValues(fieldValue(a, field), fieldValue(b, field)) * modifier
      )
    }
    const offset = input.offset ?? 0
    const limit = input.limit
    if (limit !== undefined) items = items.slice(offset, offset + limit)
    else if (offset > 0) items = items.slice(offset)

    return deepCloneValue(items)
  }

  async create(input: {
    nodeId: string
    path?: Path
    record: Record<string, unknown>
    idField?: string
  }): Promise<DataValue> {
    const target = this.getAt(input.nodeId, input.path)
    const record = toDataObject(input.record, 'record')
    if (Array.isArray(target)) {
      const idField = input.idField ?? 'id'
      const next: DataValue = { ...record }
      if (isDataObject(next) && next[idField] === undefined) next[idField] = this.newId()
      const list = [...target, next]
      this.writeAt(input.nodeId, input.path, list)
      return deepCloneValue(next)
    }
    if (isDataObject(target)) {
      const merged: DataValue = { ...target, ...record }
      this.writeAt(input.nodeId, input.path, merged)
      return deepCloneValue(merged)
    }
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidTarget,
      'data.create necesita un arreglo u objeto como destino.'
    )
  }

  async update(input: {
    nodeId: string
    path?: Path
    id: unknown
    patch: Record<string, unknown>
    idField?: string
  }): Promise<DataValue> {
    const target = this.getAt(input.nodeId, input.path)
    const patch = toDataObject(input.patch, 'patch')
    if (Array.isArray(target)) {
      const idField = input.idField ?? 'id'
      const index = target.findIndex(
        (item) => isDataObject(item) && sameIdValue((item as DataObject)[idField], input.id)
      )
      if (index === -1) {
        throw new FlowRuntimeError(FLOW_ERROR_CODES.notFound, 'Registro no encontrado.')
      }
      const current = target[index] as DataObject
      const updated: DataValue = { ...current, ...patch }
      const list = [...target]
      list[index] = updated
      this.writeAt(input.nodeId, input.path, list)
      return deepCloneValue(updated)
    }
    if (isDataObject(target)) {
      const merged: DataValue = { ...target, ...patch }
      this.writeAt(input.nodeId, input.path, merged)
      return deepCloneValue(merged)
    }
    throw new FlowRuntimeError(
      FLOW_ERROR_CODES.invalidTarget,
      'data.update necesita un arreglo u objeto como destino.'
    )
  }

  async delete(input: {
    nodeId: string
    path?: Path
    id: unknown
    idField?: string
  }): Promise<DataValue> {
    const target = this.getAt(input.nodeId, input.path)
    if (!Array.isArray(target)) {
      throw new FlowRuntimeError(
        FLOW_ERROR_CODES.invalidTarget,
        'data.delete necesita un arreglo de registros como destino.'
      )
    }
    const idField = input.idField ?? 'id'
    const index = target.findIndex(
      (item) => isDataObject(item) && sameIdValue((item as DataObject)[idField], input.id)
    )
    if (index === -1) {
      throw new FlowRuntimeError(FLOW_ERROR_CODES.notFound, 'Registro no encontrado.')
    }
    const recordId = (target[index] as DataObject)[idField]
    const list = [...target]
    list.splice(index, 1)
    this.writeAt(input.nodeId, input.path, list)
    const validated = validateTree(recordId)
    const idValue: DataValue = validated.ok ? validated.value : String(input.id)
    return { deleted: true, id: idValue }
  }
}
