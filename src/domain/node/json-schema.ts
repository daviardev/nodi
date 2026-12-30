import type { DataValue, Path } from './types'
import { isDataObject } from './value'

export interface JsonSchemaIssue {
  path: Path
  message: string
}

export interface JsonSchemaValidation {
  valid: boolean
  issues: JsonSchemaIssue[]
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function typeOf(value: DataValue): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number'
  return typeof value
}

function matchesType(value: DataValue, expected: string): boolean {
  const actual = typeOf(value)
  if (expected === 'number') return actual === 'number' || actual === 'integer'
  return actual === expected
}

function validateNode(
  value: DataValue,
  schema: UnknownRecord,
  path: Path,
  issues: JsonSchemaIssue[],
  depth: number
): void {
  if (depth > 32) {
    issues.push({ path, message: 'La profundidad del esquema supera el máximo permitido.' })
    return
  }
  const expectedType = schema.type
  if (typeof expectedType === 'string') {
    if (!matchesType(value, expectedType)) {
      issues.push({
        path,
        message: `Se esperaba ${expectedType} y se recibió ${typeOf(value)}.`
      })
      return
    }
  } else if (Array.isArray(expectedType)) {
    const allowed = expectedType.filter((item): item is string => typeof item === 'string')
    if (allowed.length > 0 && !allowed.some((item) => matchesType(value, item))) {
      issues.push({
        path,
        message: `Se esperaba ${allowed.join(' o ')} y se recibió ${typeOf(value)}.`
      })
      return
    }
  }

  if (Array.isArray(schema.enum) && !schema.enum.some((item) => Object.is(item, value))) {
    issues.push({ path, message: 'El valor no está entre las opciones permitidas (enum).' })
  }

  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) {
      issues.push({ path, message: `El texto debe tener al menos ${schema.minLength} caracteres.` })
    }
    if (typeof schema.maxLength === 'number' && value.length > schema.maxLength) {
      issues.push({ path, message: `El texto admite como máximo ${schema.maxLength} caracteres.` })
    }
    if (typeof schema.pattern === 'string') {
      try {
        if (!new RegExp(schema.pattern).test(value)) {
          issues.push({ path, message: `El texto no cumple el patrón ${schema.pattern}.` })
        }
      } catch {
        issues.push({ path, message: 'Patrón inválido en el esquema.' })
      }
    }
  }

  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) {
      issues.push({ path, message: `El número debe ser mayor o igual que ${schema.minimum}.` })
    }
    if (typeof schema.maximum === 'number' && value > schema.maximum) {
      issues.push({ path, message: `El número debe ser menor o igual que ${schema.maximum}.` })
    }
  }

  if (Array.isArray(value)) {
    if (schema.items !== undefined) {
      if (Array.isArray(schema.items)) {
        schema.items.forEach((itemSchema, index) => {
          if (index < value.length && isRecord(itemSchema)) {
            validateNode(value[index] as DataValue, itemSchema, [...path, index], issues, depth + 1)
          }
        })
      } else if (isRecord(schema.items)) {
        value.forEach((item, index) =>
          validateNode(item, schema.items as UnknownRecord, [...path, index], issues, depth + 1)
        )
      }
    }
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) {
      issues.push({ path, message: `El arreglo debe tener al menos ${schema.minItems} elementos.` })
    }
    if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) {
      issues.push({ path, message: `El arreglo admite como máximo ${schema.maxItems} elementos.` })
    }
  }

  if (isDataObject(value)) {
    const properties = isRecord(schema.properties) ? schema.properties : {}
    const required = Array.isArray(schema.required)
      ? schema.required.filter((item): item is string => typeof item === 'string')
      : []
    for (const key of required) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        issues.push({ path: [...path, key], message: `Falta el campo obligatorio «${key}».` })
      }
    }
    for (const key of Object.keys(value)) {
      const propertySchema = properties[key]
      if (isRecord(propertySchema)) {
        validateNode(value[key] as DataValue, propertySchema, [...path, key], issues, depth + 1)
      } else if (schema.additionalProperties === false && Object.keys(properties).length > 0) {
        issues.push({ path: [...path, key], message: `El campo «${key}» no está permitido.` })
      } else if (isRecord(schema.additionalProperties)) {
        validateNode(
          value[key] as DataValue,
          schema.additionalProperties,
          [...path, key],
          issues,
          depth + 1
        )
      }
    }
  }
}

/** Valida un árbol contra un subconjunto práctico de JSON Schema (draft 2020-12). */
export function validateJsonSchema(data: DataValue, schema: unknown): JsonSchemaValidation {
  if (!isRecord(schema)) {
    return { valid: false, issues: [{ path: [], message: 'El esquema debe ser un objeto JSON.' }] }
  }
  const issues: JsonSchemaIssue[] = []
  validateNode(data, schema, [], issues, 0)
  return { valid: issues.length === 0, issues }
}
