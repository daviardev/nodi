import type { DataValue } from './types'
import { isDataObject } from './value'

type JsonSchema = Record<string, unknown>

function mergeSchemas(schemas: JsonSchema[]): JsonSchema {
  if (schemas.length === 0) return {}
  if (schemas.length === 1) return schemas[0] as JsonSchema
  const serialized = new Set(schemas.map((schema) => JSON.stringify(schema)))
  if (serialized.size === 1) return schemas[0] as JsonSchema
  const objectSchemas = schemas.every((schema) => schema.type === 'object' && schema.properties)
  if (objectSchemas) {
    const properties: Record<string, JsonSchema> = {}
    const keys = new Set<string>()
    for (const schema of schemas) {
      for (const key of Object.keys(schema.properties as JsonSchema)) keys.add(key)
    }
    for (const key of keys) {
      const variants = schemas
        .map((schema) => (schema.properties as Record<string, JsonSchema>)[key])
        .filter((value): value is JsonSchema => Boolean(value))
      properties[key] = mergeSchemas(variants)
    }
    const required = (schemas[0]?.required as string[] | undefined)?.filter((key) =>
      schemas.every((schema) => ((schema.required as string[] | undefined) ?? []).includes(key))
    )
    return { type: 'object', properties, ...(required && required.length > 0 ? { required } : {}) }
  }
  return { anyOf: schemas }
}

/** Infiere un JSON Schema razonable a partir del árbol canónico de un nodo. */
export function inferJsonSchema(data: DataValue): JsonSchema {
  if (data === null) return { type: 'null' }
  if (Array.isArray(data)) {
    if (data.length === 0) return { type: 'array' }
    const itemSchemas = data.map((item) => inferJsonSchema(item))
    return { type: 'array', items: mergeSchemas(itemSchemas) }
  }
  if (isDataObject(data)) {
    const properties: Record<string, JsonSchema> = {}
    const keys = Object.keys(data)
    for (const key of keys) properties[key] = inferJsonSchema(data[key] as DataValue)
    return {
      type: 'object',
      properties,
      ...(keys.length > 0 ? { required: keys } : {})
    }
  }
  if (typeof data === 'number') {
    return { type: Number.isInteger(data) ? 'integer' : 'number' }
  }
  if (typeof data === 'boolean') return { type: 'boolean' }
  return { type: 'string' }
}
