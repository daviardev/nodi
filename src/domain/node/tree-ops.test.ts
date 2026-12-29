import { describe, expect, it } from 'vitest'
import type { Result } from './errors'
import {
  duplicateAtPath,
  getAtPath,
  moveItem,
  removeAtPath,
  renameKey,
  setAtPath,
  validateTree,
  wrapInArray,
  wrapInObject
} from './tree-ops'
import { MAX_TREE_DEPTH, type DataObject, type DataValue } from './types'

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

function sample(): DataObject {
  return {
    host: 'api.dev',
    port: 8443,
    ssl: true,
    endpoints: ['/users', '/posts'],
    nested: { a: 1, b: [10, 20] }
  }
}

function expectError(result: Result<unknown>, code: string): Result<unknown> {
  expect(result.ok).toBe(false)
  if (!result.ok) expect(result.error.code).toBe(code)
  return result
}

describe('validateTree', () => {
  it('acepta y clona un árbol JSON-safe', () => {
    const input = sample()
    const result = validateTree(input)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toEqual(input)
    expect(result.value).not.toBe(input)
    expect((result.value as DataObject).endpoints).not.toBe(input.endpoints)
  })

  it('acepta primitivos, null y claves con espacios o acentos', () => {
    for (const value of [null, true, 0, -1.5, 'hola', [], {}]) {
      expect(validateTree(value).ok).toBe(true)
    }
    expect(validateTree({ 'mi clave': 'sí', año: 2026 }).ok).toBe(true)
  })

  it('rechaza números no finitos', () => {
    expectError(validateTree(Number.NaN), 'number_not_finite')
    expectError(validateTree({ a: Number.POSITIVE_INFINITY }), 'number_not_finite')
  })

  it('rechaza valores no JSON-safe', () => {
    expectError(validateTree(undefined), 'invalid_value')
    expectError(
      validateTree(() => 1),
      'invalid_value'
    )
    expectError(validateTree(new Date()), 'invalid_value')
    expectError(validateTree(new Map()), 'invalid_value')
    expectError(validateTree(10n), 'invalid_value')
    expectError(validateTree([1, undefined]), 'invalid_value')
  })

  it('rechaza claves vacías y claves de prototipo', () => {
    expectError(validateTree({ '': 1 }), 'key_empty')
    expectError(validateTree(JSON.parse('{"__proto__": 1}')), 'key_forbidden')
    expectError(validateTree(JSON.parse('{"constructor": 1}')), 'key_forbidden')
    expectError(validateTree(JSON.parse('{"prototype": 1}')), 'key_forbidden')
  })

  it('respeta la profundidad máxima de 32', () => {
    let okValue: DataValue = 1
    for (let i = 0; i < MAX_TREE_DEPTH; i += 1) okValue = [okValue]
    expect(validateTree(okValue).ok).toBe(true)

    const tooDeep: DataValue = [okValue]
    expectError(validateTree(tooDeep), 'max_depth_exceeded')
  })

  it('detecta referencias circulares', () => {
    const circular: Record<string, unknown> = { name: 'loop' }
    circular.self = circular
    expectError(validateTree(circular), 'cycle_detected')

    const list: unknown[] = []
    list.push(list)
    expectError(validateTree(list), 'cycle_detected')
  })

  it('permite referencias compartidas sin ciclo', () => {
    const shared = { a: 1 }
    const result = validateTree({ first: shared, second: shared })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const value = result.value as DataObject
    expect(value.first).toEqual({ a: 1 })
    expect(value.first).not.toBe(value.second)
  })
})

describe('getAtPath', () => {
  it('lee en la raíz y en rutas anidadas', () => {
    const root = sample()
    expect(getAtPath(root, [])).toEqual({ ok: true, value: root })
    expect(getAtPath(root, ['host'])).toEqual({ ok: true, value: 'api.dev' })
    expect(getAtPath(root, ['endpoints', 1])).toEqual({ ok: true, value: '/posts' })
    expect(getAtPath(root, ['nested', 'b', 0])).toEqual({ ok: true, value: 10 })
  })

  it('devuelve errores tipados para rutas inválidas o inexistentes', () => {
    const root = sample()
    expectError(getAtPath(root, ['missing']), 'path_not_found')
    expectError(getAtPath(root, ['endpoints', 9]), 'path_not_found')
    expectError(getAtPath(root, ['host', 'x']), 'type_mismatch')
    expectError(getAtPath(root, [0]), 'type_mismatch')
    expectError(getAtPath(root, ['']), 'invalid_path')
    expectError(getAtPath(root, [-1]), 'invalid_path')
    expectError(getAtPath(root, [1.5]), 'invalid_path')
    expectError(getAtPath(root, ['__proto__']), 'invalid_path')
  })
})

describe('setAtPath', () => {
  it('actualiza y añade claves sin mutar la entrada', () => {
    const root = deepFreeze(sample())
    const changed = setAtPath(root, ['host'], 'nuevo.dev')
    expect(changed.ok).toBe(true)
    if (!changed.ok) return
    expect((changed.value as DataObject).host).toBe('nuevo.dev')
    expect(root.host).toBe('api.dev')
    expect(changed.value).not.toBe(root)

    const added = setAtPath(root, ['nested', 'c'], 'nuevo')
    expect(added.ok).toBe(true)
    if (added.ok)
      expect((added.value as DataObject).nested).toEqual({ a: 1, b: [10, 20], c: 'nuevo' })
  })

  it('añade al final de un arreglo y actualiza índices existentes', () => {
    const root = sample()
    const appended = setAtPath(root, ['endpoints', 2], '/new')
    expect(appended.ok && (appended.value as DataObject).endpoints).toEqual([
      '/users',
      '/posts',
      '/new'
    ])

    const replaced = setAtPath(root, ['endpoints', 0], '/inicio')
    expect(replaced.ok && (replaced.value as DataObject).endpoints).toEqual(['/inicio', '/posts'])

    expectError(setAtPath(root, ['endpoints', 5], 'x'), 'index_out_of_range')
  })

  it('permite reemplazar la raíz con una ruta vacía', () => {
    const root = sample()
    const changed = setAtPath(root, [], [1, 2, 3])
    expect(changed).toEqual({ ok: true, value: [1, 2, 3] })
  })

  it('valida el valor nuevo antes de insertarlo', () => {
    const root = sample()
    expectError(setAtPath(root, ['x'], Number.POSITIVE_INFINITY), 'number_not_finite')
    expectError(
      setAtPath(root, ['x'], JSON.parse('{"__proto__": 1}') as DataValue),
      'key_forbidden'
    )
  })

  it('rechaza rutas cuyo contenedor no existe o no coincide', () => {
    const root = sample()
    expectError(setAtPath(root, ['missing', 'deep'], 1), 'path_not_found')
    expectError(setAtPath(root, ['host', 'x'], 1), 'type_mismatch')
    expectError(setAtPath(root, ['endpoints', 'x'], 1), 'type_mismatch')
    expectError(setAtPath(root, ['nested', 'b', -1], 1), 'invalid_path')
    expectError(setAtPath(root, [''], 1), 'invalid_path')
  })

  it('impide contaminar el prototipo', () => {
    const root = sample()
    expectError(setAtPath(root, ['__proto__'], 1), 'invalid_path')
    expectError(setAtPath(root, ['constructor'], 1), 'invalid_path')
    expect(Object.prototype.hasOwnProperty.call(root, '__proto__')).toBe(false)
  })
})

describe('removeAtPath', () => {
  it('elimina claves e índices sin mutar la entrada', () => {
    const root = deepFreeze(sample())
    const noHost = removeAtPath(root, ['host'])
    expect(noHost.ok).toBe(true)
    if (noHost.ok) expect(noHost.value).not.toHaveProperty('host')
    expect(root.host).toBe('api.dev')

    const noPost = removeAtPath(root, ['endpoints', 1])
    expect(noPost.ok && (noPost.value as DataObject).endpoints).toEqual(['/users'])
  })

  it('devuelve errores tipados', () => {
    const root = sample()
    expectError(removeAtPath(root, []), 'invalid_root')
    expectError(removeAtPath(root, ['missing']), 'path_not_found')
    expectError(removeAtPath(root, ['endpoints', 4]), 'path_not_found')
    expectError(removeAtPath(root, ['host', 'x']), 'type_mismatch')
  })
})

describe('renameKey', () => {
  it('renombra conservando el orden y el valor', () => {
    const root = deepFreeze(sample())
    const result = renameKey(root, ['nested', 'a'], 'alpha')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const nested = (result.value as DataObject).nested as DataObject
    expect(Object.keys(nested)).toEqual(['alpha', 'b'])
    expect(nested.alpha).toBe(1)
    expect(root.nested).toEqual({ a: 1, b: [10, 20] })
  })

  it('permite renombrar a la misma clave y rechaza duplicados o claves inválidas', () => {
    const root = sample()
    expect(renameKey(root, ['host'], 'host')).toEqual({ ok: true, value: root })
    expectError(renameKey(root, ['host'], 'port'), 'key_duplicate')
    expectError(renameKey(root, ['host'], ''), 'key_empty')
    expectError(renameKey(root, ['host'], '__proto__'), 'key_forbidden')
    expectError(renameKey(root, ['missing'], 'x'), 'path_not_found')
    expectError(renameKey(root, ['endpoints', 0], 'x'), 'type_mismatch')
    expectError(renameKey(root, [], 'x'), 'invalid_root')
  })
})

describe('duplicateAtPath', () => {
  it('duplica una clave como *_copia justo después', () => {
    const root = deepFreeze(sample())
    const result = duplicateAtPath(root, ['host'])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const keys = Object.keys(result.value as DataObject)
    expect(keys.slice(0, 2)).toEqual(['host', 'host_copia'])
    expect((result.value as DataObject).host_copia).toBe('api.dev')
  })

  it('resuelve colisiones de nombre con sufijo numérico', () => {
    const root = { a: 1, a_copia: 2, a_copia_2: 3 }
    const result = duplicateAtPath(root, ['a'])
    expect(result.ok).toBe(true)
    if (result.ok) expect((result.value as DataObject).a_copia_3).toBe(1)
  })

  it('duplica un elemento de arreglo tras el original con copia profunda', () => {
    const root = { list: [{ id: 1 }, { id: 2 }] }
    const result = duplicateAtPath(root, ['list', 0])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const list = (result.value as DataObject).list as DataObject[]
    expect(list).toEqual([{ id: 1 }, { id: 1 }, { id: 2 }])
    expect(list[0]).not.toBe(list[1])
  })

  it('devuelve errores tipados', () => {
    const root = sample()
    expectError(duplicateAtPath(root, []), 'invalid_root')
    expectError(duplicateAtPath(root, ['missing']), 'path_not_found')
    expectError(duplicateAtPath(root, ['endpoints', 5]), 'path_not_found')
  })
})

describe('moveItem', () => {
  it('reordena elementos dentro de un arreglo', () => {
    const root = deepFreeze({ list: ['a', 'b', 'c', 'd'] })
    const toStart = moveItem(root, ['list', 3], ['list', 0])
    expect(toStart.ok && (toStart.value as DataObject).list).toEqual(['d', 'a', 'b', 'c'])

    const toEnd = moveItem(root, ['list', 0], ['list', 3])
    expect(toEnd.ok && (toEnd.value as DataObject).list).toEqual(['b', 'c', 'd', 'a'])

    const middle = moveItem(root, ['list', 0], ['list', 1])
    expect(middle.ok && (middle.value as DataObject).list).toEqual(['b', 'a', 'c', 'd'])
  })

  it('reordena claves dentro del mismo objeto colocándolas en la posición destino', () => {
    const root = deepFreeze({ a: 1, b: 2, c: 3, d: 4 })
    const forward = moveItem(root, ['a'], ['c'])
    expect(forward.ok).toBe(true)
    if (forward.ok) {
      expect(Object.keys(forward.value as DataObject)).toEqual(['b', 'c', 'a', 'd'])
      expect(forward.value).toEqual({ b: 2, c: 3, a: 1, d: 4 })
    }
    const backward = moveItem(root, ['d'], ['b'])
    expect(backward.ok).toBe(true)
    if (backward.ok) expect(Object.keys(backward.value as DataObject)).toEqual(['a', 'd', 'b', 'c'])
    const toEnd = moveItem(root, ['a'], ['d'])
    expect(toEnd.ok).toBe(true)
    if (toEnd.ok) expect(Object.keys(toEnd.value as DataObject)).toEqual(['b', 'c', 'd', 'a'])
    const toStart = moveItem(root, ['d'], ['a'])
    expect(toStart.ok).toBe(true)
    if (toStart.ok) expect(Object.keys(toStart.value as DataObject)).toEqual(['d', 'a', 'b', 'c'])
    expect(root).toEqual({ a: 1, b: 2, c: 3, d: 4 })
  })

  it('mueve un valor entre contenedores y renombra claves', () => {
    const root = { a: { x: 1 }, b: { y: 2 }, list: [1, 2] }
    const betweenObjects = moveItem(root, ['a', 'x'], ['b', 'x'])
    expect(betweenObjects.ok).toBe(true)
    if (betweenObjects.ok) {
      expect(betweenObjects.value).toEqual({ a: {}, b: { y: 2, x: 1 }, list: [1, 2] })
    }

    const toArray = moveItem(root, ['a', 'x'], ['list', 2])
    expect(toArray.ok && (toArray.value as DataObject).list).toEqual([1, 2, 1])

    const renamed = moveItem(root, ['a', 'x'], ['b', 'z'])
    expect(renamed.ok).toBe(true)
    if (renamed.ok) {
      expect(renamed.value).toEqual({ a: {}, b: { y: 2, z: 1 }, list: [1, 2] })
    }
  })

  it('rechaza movimientos inválidos', () => {
    const root = sample()
    expect(moveItem(root, ['host'], ['host'])).toEqual({ ok: true, value: root })
    expectError(moveItem(root, ['nested'], ['nested', 'a']), 'invalid_move')
    expectError(moveItem(root, ['nested', 'a'], ['nested']), 'invalid_move')
    expectError(moveItem(root, [], ['host']), 'invalid_move')
    expectError(moveItem(root, ['host'], []), 'invalid_move')
    expectError(moveItem(root, ['missing'], ['x']), 'path_not_found')
    expectError(moveItem(root, ['endpoints', 0], ['endpoints', 9]), 'index_out_of_range')
  })
})

describe('wrapInObject y wrapInArray', () => {
  it('envuelve un valor anidado sin mutar la entrada', () => {
    const root = deepFreeze(sample())
    const wrappedObject = wrapInObject(root, ['host'])
    expect(wrappedObject.ok && (wrappedObject.value as DataObject).host).toEqual({
      value: 'api.dev'
    })
    expect(root.host).toBe('api.dev')

    const wrappedArray = wrapInArray(root, ['port'])
    expect(wrappedArray.ok && (wrappedArray.value as DataObject).port).toEqual([8443])

    const customKey = wrapInObject(root, ['nested', 'a'], 'contenido')
    expect(customKey.ok).toBe(true)
    if (customKey.ok) {
      expect(((customKey.value as DataObject).nested as DataObject).a).toEqual({ contenido: 1 })
    }
  })

  it('permite envolver la raíz y valida la clave personalizada', () => {
    const root = sample()
    expect(wrapInArray(root, [])).toEqual({ ok: true, value: [root] })
    const wrapped = wrapInObject(root, [], 'nodo')
    expect(wrapped.ok && Object.keys(wrapped.value as DataObject)).toEqual(['nodo'])
    expectError(wrapInObject(root, ['host'], ''), 'key_empty')
    expectError(wrapInObject(root, ['host'], '__proto__'), 'key_forbidden')
    expectError(wrapInObject(root, ['missing']), 'path_not_found')
    expectError(wrapInArray(root, ['host', 'x']), 'type_mismatch')
  })
})
