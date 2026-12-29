import { fail, ok, type Result } from './errors'
import { parentPath, pathEquals, isPathPrefix, isValidPath } from './path'
import { MAX_TREE_DEPTH, type DataArray, type DataObject, type DataValue, type Path } from './types'
import {
  deepCloneValue,
  hasOwnKey,
  isDataObject,
  isPlainObject,
  isValidIndex,
  isValidKey
} from './value'

/* ─── Validación del árbol canónico ─────────────────── */

export interface ValidateTreeOptions {
  maxDepth?: number
}

/**
 * Valida que `value` sea un árbol JSON-safe y devuelve una copia limpia.
 * Reglas (§8.1): claves no vacías y únicas, sin claves de prototipo,
 * números finitos, profundidad ≤ 32 y sin ciclos.
 */
export function validateTree(value: unknown, options: ValidateTreeOptions = {}): Result<DataValue> {
  const maxDepth = options.maxDepth ?? MAX_TREE_DEPTH
  const ancestors = new Set<object>()

  const visit = (current: unknown, path: Path, depth: number): Result<DataValue> => {
    if (depth > maxDepth) return fail('max_depth_exceeded', path)
    if (current === null) return ok(null)

    const kind = typeof current
    if (kind === 'boolean' || kind === 'string') return ok(current as boolean | string)
    if (kind === 'number') {
      if (!Number.isFinite(current as number)) return fail('number_not_finite', path)
      return ok(current as number)
    }

    if (Array.isArray(current)) {
      if (ancestors.has(current)) return fail('cycle_detected', path)
      ancestors.add(current)
      const copy: DataArray = []
      for (let index = 0; index < current.length; index += 1) {
        const child = visit(current[index], [...path, index], depth + 1)
        if (!child.ok) {
          ancestors.delete(current)
          return child
        }
        copy.push(child.value)
      }
      ancestors.delete(current)
      return ok(copy)
    }

    if (isPlainObject(current)) {
      if (ancestors.has(current)) return fail('cycle_detected', path)
      ancestors.add(current)
      const copy: DataObject = {}
      for (const key of Object.keys(current)) {
        if (key.length === 0) {
          ancestors.delete(current)
          return fail('key_empty', [...path, key])
        }
        if (!isValidKey(key)) {
          ancestors.delete(current)
          return fail('key_forbidden', [...path, key])
        }
        const child = visit(current[key], [...path, key], depth + 1)
        if (!child.ok) {
          ancestors.delete(current)
          return child
        }
        copy[key] = child.value
      }
      ancestors.delete(current)
      return ok(copy)
    }

    return fail('invalid_value', path)
  }

  return visit(value, [], 0)
}

/* ─── Lectura ───────────────────────────────────────── */

export function getAtPath(root: DataValue, path: Path): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)

  let current: DataValue = root
  for (let index = 0; index < path.length; index += 1) {
    const segment = path[index] as string | number
    if (typeof segment === 'string') {
      if (!isDataObject(current)) return fail('type_mismatch', path.slice(0, index))
      if (!hasOwnKey(current, segment)) return fail('path_not_found', path.slice(0, index + 1))
      current = current[segment] as DataValue
    } else {
      if (!Array.isArray(current)) return fail('type_mismatch', path.slice(0, index))
      if (!isValidIndex(segment) || segment >= current.length) {
        return fail('path_not_found', path.slice(0, index + 1))
      }
      current = current[segment] as DataValue
    }
  }

  return ok(current)
}

/* ─── Actualización genérica del contenedor padre ───── */

type ContainerUpdater = (container: DataValue) => Result<DataValue>

function updateAtParent(
  root: DataValue,
  containerPath: Path,
  update: ContainerUpdater
): Result<DataValue> {
  if (!isValidPath(containerPath)) return fail('invalid_path', containerPath)

  const recurse = (node: DataValue, index: number): Result<DataValue> => {
    if (index === containerPath.length) return update(node)

    const segment = containerPath[index] as string | number
    if (typeof segment === 'string') {
      if (!isDataObject(node)) return fail('type_mismatch', containerPath.slice(0, index))
      if (!hasOwnKey(node, segment))
        return fail('path_not_found', containerPath.slice(0, index + 1))
      const child = recurse(node[segment] as DataValue, index + 1)
      if (!child.ok) return child
      return ok({ ...node, [segment]: child.value })
    }

    if (!Array.isArray(node)) return fail('type_mismatch', containerPath.slice(0, index))
    if (segment < 0 || segment >= node.length) {
      return fail('path_not_found', containerPath.slice(0, index + 1))
    }
    const child = recurse(node[segment] as DataValue, index + 1)
    if (!child.ok) return child
    const copy = [...node]
    copy[segment] = child.value
    return ok(copy)
  }

  return recurse(root, 0)
}

/* ─── Escritura ─────────────────────────────────────── */

/**
 * Asigna `value` en `path`. Si el último segmento es una clave nueva o el
 * índice final de un arreglo, se añade; el resto de la ruta debe existir.
 * Una ruta vacía reemplaza la raíz.
 */
export function setAtPath(root: DataValue, path: Path, value: DataValue): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  const validated = validateTree(value)
  if (!validated.ok) return validated
  const nextValue = validated.value

  if (path.length === 0) return ok(nextValue)

  const segment = path[path.length - 1] as string | number
  const containerPath = parentPath(path)

  return updateAtParent(root, containerPath, (container) => {
    if (typeof segment === 'string') {
      if (!isDataObject(container)) return fail('type_mismatch', containerPath)
      if (!isValidKey(segment)) {
        return fail(segment.length === 0 ? 'key_empty' : 'key_forbidden', [
          ...containerPath,
          segment
        ])
      }
      return ok({ ...container, [segment]: nextValue })
    }

    if (!Array.isArray(container)) return fail('type_mismatch', containerPath)
    if (!isValidIndex(segment)) return fail('invalid_path', [...containerPath, segment])
    if (segment > container.length) return fail('index_out_of_range', [...containerPath, segment])
    const copy = [...container]
    if (segment === copy.length) copy.push(nextValue)
    else copy[segment] = nextValue
    return ok(copy)
  })
}

export function removeAtPath(root: DataValue, path: Path): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  if (path.length === 0) return fail('invalid_root')

  const segment = path[path.length - 1] as string | number
  const containerPath = parentPath(path)

  return updateAtParent(root, containerPath, (container) => {
    if (typeof segment === 'string') {
      if (!isDataObject(container)) return fail('type_mismatch', containerPath)
      if (!hasOwnKey(container, segment)) return fail('path_not_found', path)
      const copy: DataObject = { ...container }
      delete copy[segment]
      return ok(copy)
    }

    if (!Array.isArray(container)) return fail('type_mismatch', containerPath)
    if (segment < 0 || segment >= container.length) return fail('path_not_found', path)
    const copy = [...container]
    copy.splice(segment, 1)
    return ok(copy)
  })
}

/* ─── Renombrar ─────────────────────────────────────── */

export function renameKey(root: DataValue, path: Path, newKey: string): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  if (path.length === 0) return fail('invalid_root')
  if (newKey.length === 0) return fail('key_empty', path)
  if (!isValidKey(newKey)) return fail('key_forbidden', path)

  const oldKey = path[path.length - 1]
  if (typeof oldKey !== 'string') return fail('type_mismatch', path)

  const containerPath = parentPath(path)
  return updateAtParent(root, containerPath, (container) => {
    if (!isDataObject(container)) return fail('type_mismatch', containerPath)
    if (!hasOwnKey(container, oldKey)) return fail('path_not_found', path)
    if (oldKey === newKey) return ok(container)
    if (hasOwnKey(container, newKey)) return fail('key_duplicate', [...containerPath, newKey])

    const copy: DataObject = {}
    for (const key of Object.keys(container)) {
      copy[key === oldKey ? newKey : key] = container[key] as DataValue
    }
    return ok(copy)
  })
}

/* ─── Duplicar ──────────────────────────────────────── */

function nextCopyKey(container: DataObject, baseKey: string): string {
  const base = `${baseKey}_copia`
  if (!hasOwnKey(container, base)) return base
  let counter = 2
  while (hasOwnKey(container, `${base}_${counter}`)) counter += 1
  return `${base}_${counter}`
}

/** Duplica el valor en `path`: inserta copia tras el índice o con clave `*_copia`. */
export function duplicateAtPath(root: DataValue, path: Path): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  if (path.length === 0) return fail('invalid_root')

  const segment = path[path.length - 1] as string | number
  const containerPath = parentPath(path)

  return updateAtParent(root, containerPath, (container) => {
    if (typeof segment === 'string') {
      if (!isDataObject(container)) return fail('type_mismatch', containerPath)
      if (!hasOwnKey(container, segment)) return fail('path_not_found', path)
      const copyKey = nextCopyKey(container, segment)
      const duplicated = deepCloneValue(container[segment] as DataValue)
      const copy: DataObject = {}
      for (const key of Object.keys(container)) {
        copy[key] = container[key] as DataValue
        if (key === segment) copy[copyKey] = duplicated
      }
      return ok(copy)
    }

    if (!Array.isArray(container)) return fail('type_mismatch', containerPath)
    if (segment < 0 || segment >= container.length) return fail('path_not_found', path)
    const copy = [...container]
    copy.splice(segment + 1, 0, deepCloneValue(container[segment] as DataValue))
    return ok(copy)
  })
}

/* ─── Mover ─────────────────────────────────────────── */

/**
 * Mueve el valor de `from` a `to`. En arreglos, `to` es el índice donde se
 * inserta tras extraer el elemento (permite reordenar y mover entre ramas).
 * No sobrescribe rutas existentes ni mueve un valor dentro de sí mismo.
 */
export function moveItem(root: DataValue, from: Path, to: Path): Result<DataValue> {
  if (!isValidPath(from) || !isValidPath(to)) return fail('invalid_path')
  if (from.length === 0 || to.length === 0) return fail('invalid_move')
  if (pathEquals(from, to)) return ok(root)
  if (isPathPrefix(from, to) || isPathPrefix(to, from)) return fail('invalid_move', to)

  const fromParent = parentPath(from)
  const toParent = parentPath(to)
  const fromKey = from[from.length - 1] as string | number
  const toKey = to[to.length - 1] as string | number

  // Reordenar claves dentro del mismo objeto: mover `from` a la posición de `to`.
  if (
    pathEquals(fromParent, toParent) &&
    typeof fromKey === 'string' &&
    typeof toKey === 'string'
  ) {
    const destParent = getAtPath(root, toParent)
    if (destParent.ok && isDataObject(destParent.value) && hasOwnKey(destParent.value, toKey)) {
      return updateAtParent(root, fromParent, (container) => {
        if (!isDataObject(container)) return fail('type_mismatch', fromParent)
        if (!hasOwnKey(container, fromKey)) return fail('path_not_found', from)
        if (fromKey === toKey) return ok(container)
        const keys = Object.keys(container)
        const destinationIndex = keys.indexOf(toKey)
        const rest = keys.filter((key) => key !== fromKey)
        const insertIndex = Math.min(destinationIndex, rest.length)
        rest.splice(insertIndex, 0, fromKey)
        const copy: DataObject = {}
        for (const key of rest) copy[key] = container[key] as DataValue
        return ok(copy)
      })
    }
  }

  const source = getAtPath(root, from)
  if (!source.ok) return source

  const removed = removeAtPath(root, from)
  if (!removed.ok) return removed

  const destKey = to[to.length - 1] as string | number
  return updateAtParent(removed.value, parentPath(to), (container) => {
    if (typeof destKey === 'string') {
      if (!isDataObject(container)) return fail('type_mismatch', to)
      if (hasOwnKey(container, destKey)) return fail('path_exists', to)
      return ok({ ...container, [destKey]: source.value })
    }

    if (!Array.isArray(container)) return fail('type_mismatch', to)
    if (destKey > container.length) return fail('index_out_of_range', to)
    const copy = [...container]
    copy.splice(destKey, 0, source.value)
    return ok(copy)
  })
}

/* ─── Envolver ──────────────────────────────────────── */

function replaceAt(
  root: DataValue,
  path: Path,
  build: (value: DataValue) => DataValue
): Result<DataValue> {
  if (path.length === 0) return ok(build(root))
  const segment = path[path.length - 1] as string | number
  const containerPath = parentPath(path)

  return updateAtParent(root, containerPath, (container) => {
    if (typeof segment === 'string') {
      if (!isDataObject(container)) return fail('type_mismatch', containerPath)
      if (!hasOwnKey(container, segment)) return fail('path_not_found', path)
      return ok({ ...container, [segment]: build(container[segment] as DataValue) })
    }

    if (!Array.isArray(container)) return fail('type_mismatch', containerPath)
    if (segment < 0 || segment >= container.length) return fail('path_not_found', path)
    const copy = [...container]
    copy[segment] = build(container[segment] as DataValue)
    return ok(copy)
  })
}

/** Envuelve el valor en un objeto `{ [key]: valor }` (clave por defecto `value`). */
export function wrapInObject(root: DataValue, path: Path, key = 'value'): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  if (key.length === 0) return fail('key_empty', path)
  if (!isValidKey(key)) return fail('key_forbidden', path)
  return replaceAt(root, path, (value) => ({ [key]: value }))
}

/** Envuelve el valor en un arreglo `[valor]`. */
export function wrapInArray(root: DataValue, path: Path): Result<DataValue> {
  if (!isValidPath(path)) return fail('invalid_path', path)
  return replaceAt(root, path, (value) => [value])
}
