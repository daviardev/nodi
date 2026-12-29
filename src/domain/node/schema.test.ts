import { describe, expect, it } from 'vitest'
import {
  dataValueSchema,
  formatIdSchema,
  nodeDocumentSchema,
  nodeNameSchema,
  pathSchema
} from './schema'

describe('schemas Zod del nodo', () => {
  it('valida formatos conocidos', () => {
    for (const format of ['json', 'toml', 'xml', 'csv', 'ts']) {
      expect(formatIdSchema.safeParse(format).success).toBe(true)
    }
    expect(formatIdSchema.safeParse('yaml').success).toBe(false)
  })

  it('valida nombres recortados y con longitud máxima', () => {
    expect(nodeNameSchema.parse('  api_config  ')).toBe('api_config')
    expect(nodeNameSchema.safeParse('').success).toBe(false)
    expect(nodeNameSchema.safeParse('   ').success).toBe(false)
    expect(nodeNameSchema.safeParse('a'.repeat(121)).success).toBe(false)
  })

  it('valida rutas', () => {
    expect(pathSchema.safeParse(['a', 0]).success).toBe(true)
    expect(pathSchema.safeParse(['', 0]).success).toBe(false)
    expect(pathSchema.safeParse(['a', -1]).success).toBe(false)
    expect(pathSchema.safeParse('a').success).toBe(false)
  })

  it('valida árboles JSON-safe y rechaza casos de dominio', () => {
    const ok = dataValueSchema.safeParse({ a: [1, 'dos', true, null], b: { c: 3 } })
    expect(ok.success).toBe(true)

    expect(dataValueSchema.safeParse(undefined).success).toBe(false)
    expect(dataValueSchema.safeParse(Number.POSITIVE_INFINITY).success).toBe(false)
    expect(dataValueSchema.safeParse({ '': 1 }).success).toBe(false)
    expect(dataValueSchema.safeParse(JSON.parse('{"__proto__": 1}')).success).toBe(false)

    let deep: unknown = 1
    for (let i = 0; i < 33; i += 1) deep = [deep]
    expect(dataValueSchema.safeParse(deep).success).toBe(false)
  })

  it('valida un NodeDocument completo', () => {
    const doc = {
      id: '9b2f1c2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f',
      name: 'api_config',
      format: 'json',
      data: { host: 'api.dev', port: 8443, ssl: true },
      createdAt: '2026-12-28T10:00:00.000Z',
      updatedAt: '2026-12-28T10:00:00.000Z'
    }
    expect(nodeDocumentSchema.safeParse(doc).success).toBe(true)
    expect(nodeDocumentSchema.safeParse({ ...doc, id: 'no-uuid' }).success).toBe(false)
    expect(nodeDocumentSchema.safeParse({ ...doc, format: 'yaml' }).success).toBe(false)
    expect(nodeDocumentSchema.safeParse({ ...doc, createdAt: 'ayer' }).success).toBe(false)
    expect(nodeDocumentSchema.safeParse({ ...doc, data: { bad: Number.NaN } }).success).toBe(false)
  })
})
