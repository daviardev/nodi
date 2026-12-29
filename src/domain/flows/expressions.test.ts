import { describe, expect, it } from 'vitest'
import {
  compareFieldValue,
  compareValues,
  deepEqualValues,
  extractTemplateExpressions,
  getAtExpressionPath,
  parseExpressionPath,
  resolveExpression,
  resolveValue,
  type ExpressionContext
} from './expressions'

const context: ExpressionContext = {
  request: {
    method: 'POST',
    path: '/pedidos/42',
    params: { id: '42' },
    query: { estado: 'nuevo', tags: ['a', 'b'] },
    headers: { authorization: 'Bearer x' },
    body: { cliente: 'Ana', items: [{ id: 1, nombre: 'Uno' }] }
  },
  steps: {
    crear: {
      ok: true,
      output: { id: 7, meta: { total: 59.9, activo: true, vacio: null } },
      durationMs: 5
    },
    fallo: { ok: false, error: { code: 'not_found', message: 'No existe' }, durationMs: 1 }
  },
  secrets: { token: 's3cr3t' }
}

describe('parseExpressionPath y acceso seguro', () => {
  it('parsea rutas con puntos, índices y claves entrecomilladas', () => {
    expect(parseExpressionPath('steps.crear.output.id')).toEqual({
      path: ['steps', 'crear', 'output', 'id']
    })
    expect(parseExpressionPath(' request.body.items[0].nombre ')).toEqual({
      path: ['request', 'body', 'items', 0, 'nombre']
    })
    expect(parseExpressionPath("steps.crear.output['id']")).toEqual({
      path: ['steps', 'crear', 'output', 'id']
    })
    expect(parseExpressionPath('steps.crear.output["meta"]["total"]').path).toEqual([
      'steps',
      'crear',
      'output',
      'meta',
      'total'
    ])
    expect(parseExpressionPath('a[1][2]').path).toEqual(['a', 1, 2])
  })

  it('devuelve error para expresiones mal formadas', () => {
    expect(parseExpressionPath('').error).toBeTruthy()
    expect(parseExpressionPath('.a').error).toBeTruthy()
    expect(parseExpressionPath('a.').error).toBeTruthy()
    expect(parseExpressionPath('a[-1]').error).toBeTruthy()
    expect(parseExpressionPath("a['sin cerrar]").error).toBeTruthy()
    expect(parseExpressionPath('a[]').error).toBeTruthy()
    expect(parseExpressionPath('a..b').error).toBeTruthy()
    expect(parseExpressionPath('a b').error).toBeTruthy()
  })

  it('resuelve rutas sin tocar el prototipo', () => {
    expect(getAtExpressionPath({ a: [{ b: 1 }] }, ['a', 0, 'b'])).toEqual({ found: true, value: 1 })
    expect(getAtExpressionPath({ a: 1 }, ['b'])).toEqual({ found: false, value: null })
    expect(getAtExpressionPath({ a: 1 }, ['toString'])).toEqual({ found: false, value: null })
    expect(getAtExpressionPath({ a: 1 }, ['__proto__'])).toEqual({ found: false, value: null })
    expect(getAtExpressionPath([1, 2], ['length'])).toEqual({ found: true, value: 2 })
    expect(getAtExpressionPath([1, 2], [5])).toEqual({ found: false, value: null })
    expect(getAtExpressionPath(null, ['a'])).toEqual({ found: false, value: null })
  })
})

describe('resolveExpression y resolveValue', () => {
  it('devuelve valores tipados para expresiones exactas', () => {
    expect(resolveExpression('steps.crear.output.meta', context)).toEqual({
      value: { total: 59.9, activo: true, vacio: null },
      missing: false,
      warnings: []
    })
    expect(resolveExpression('steps.crear.output.id', context).value).toBe(7)
    expect(resolveExpression('steps.crear.ok', context).value).toBe(true)
    expect(resolveExpression('steps.fallo.error.code', context).value).toBe('not_found')
    expect(resolveExpression('secrets.token', context).value).toBe('s3cr3t')
    expect(resolveExpression('request.query.tags[1]', context).value).toBe('b')
  })

  it('resuelve null con aviso si la ruta no existe o es inválida', () => {
    const missing = resolveExpression('steps.crear.output.noExiste', context)
    expect(missing.value).toBeNull()
    expect(missing.missing).toBe(true)
    expect(missing.warnings[0]).toContain('noExiste')

    const invalid = resolveExpression('steps..crear', context)
    expect(invalid.value).toBeNull()
    expect(invalid.missing).toBe(true)
    expect(invalid.warnings[0]).toContain('no válida')

    const unknownScope = resolveExpression('foo.bar', context)
    expect(unknownScope.value).toBeNull()
    expect(unknownScope.missing).toBe(true)
  })

  it('resuelve objetos y arreglos anidados: exactas tipadas y mixtas a texto', () => {
    const exactObject = resolveValue(
      {
        id: '{{steps.crear.output.id}}',
        ok: '{{steps.crear.ok}}',
        total: '{{steps.crear.output.meta.total}}'
      },
      context
    )
    expect(exactObject.value).toEqual({ id: 7, ok: true, total: 59.9 })
    expect(exactObject.warnings).toEqual([])

    const mixed = resolveValue(
      {
        texto: 'Pedido {{steps.crear.output.id}} para {{request.body.cliente}}',
        lista: ['{{request.query.tags[0]}}', '{{request.query.estado}}'],
        falta: 'Hola {{no.existe}}!',
        anidado: ['{{no.existe}}'],
        n: 3,
        b: true,
        vacio: null
      },
      context
    )
    expect(mixed.value).toEqual({
      texto: 'Pedido 7 para Ana',
      lista: ['a', 'nuevo'],
      falta: 'Hola !',
      anidado: [null],
      n: 3,
      b: true,
      vacio: null
    })
    expect(mixed.warnings).toHaveLength(2)
    expect(mixed.warnings[0]).toContain('no.existe')
  })

  it('extrae expresiones exactas y mixtas', () => {
    expect(extractTemplateExpressions('{{steps.a.output}}')).toEqual(['steps.a.output'])
    expect(extractTemplateExpressions('Hola {{nombre}} y {{otro.x}}')).toEqual(['nombre', 'otro.x'])
    expect(extractTemplateExpressions('sin expresiones')).toEqual([])
  })
})

describe('comparaciones', () => {
  it('compara valores con eq/neq/exists/empty/contains y orden', () => {
    expect(compareValues({ a: 1, b: [1] }, 'eq', { b: [1], a: 1 })).toBe(true)
    expect(compareValues([1, 2], 'eq', [1, 2])).toBe(true)
    expect(compareValues(1, 'neq', '1')).toBe(true)
    expect(compareValues(null, 'exists')).toBe(false)
    expect(compareValues(0, 'exists')).toBe(true)
    expect(compareValues('', 'empty')).toBe(true)
    expect(compareValues([], 'empty')).toBe(true)
    expect(compareValues({}, 'empty')).toBe(true)
    expect(compareValues(false, 'empty')).toBe(false)
    expect(compareValues('hola mundo', 'contains', 'mundo')).toBe(true)
    expect(compareValues([1, 2, 3], 'contains', 2)).toBe(true)
    expect(compareValues({ a: 1 }, 'contains', 'a')).toBe(false)
    expect(compareValues(5, 'gt', 3)).toBe(true)
    expect(compareValues('b', 'gte', 'a')).toBe(true)
    expect(compareValues('a', 'lt', 'b')).toBe(true)
    expect(compareValues(3, 'lte', 3)).toBe(true)
    expect(compareValues(3, 'gt', '3')).toBe(false)
    expect(deepEqualValues({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(deepEqualValues('a', 'a')).toBe(true)
  })

  it('evalúa campos de objetos y elementos sin campo', () => {
    expect(compareFieldValue({ estado: 'pagado', total: 10 }, 'estado', 'eq', 'pagado')).toBe(true)
    expect(compareFieldValue({ total: 10 }, 'total', 'gte', 10)).toBe(true)
    expect(compareFieldValue({ total: 10 }, 'falta', 'exists')).toBe(false)
    expect(compareFieldValue('texto', undefined, 'contains', 'ext')).toBe(true)
    expect(compareFieldValue(2, undefined, 'eq', 2)).toBe(true)
  })
})
