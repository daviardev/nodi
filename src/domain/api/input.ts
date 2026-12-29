import { isPlainObject } from '@/domain/node/value'
import type { DataValue } from '@/domain/node/types'
import type {
  EndpointInput,
  EndpointInputField,
  EndpointRequestData,
  InputValidationIssue,
  InputValidationResult
} from './types'

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function defaultToString(value: DataValue): string {
  if (value === null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function validateLocationValue(
  raw: string,
  field: EndpointInputField,
  issues: InputValidationIssue[]
): void {
  if (field.type === 'string') return
  if (field.type === 'number') {
    if (raw.trim().length === 0 || !Number.isFinite(Number(raw))) {
      issues.push({ field: field.name, message: 'Debe ser un número.' })
    }
    return
  }
  if (field.type === 'boolean') {
    if (raw !== 'true' && raw !== 'false') {
      issues.push({ field: field.name, message: 'Debe ser true o false.' })
    }
    return
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (field.type === 'array' && !Array.isArray(parsed)) {
      issues.push({ field: field.name, message: 'Debe ser un arreglo JSON.' })
    } else if (field.type === 'object' && !isPlainObject(parsed)) {
      issues.push({ field: field.name, message: 'Debe ser un objeto JSON.' })
    }
  } catch {
    issues.push({
      field: field.name,
      message: field.type === 'array' ? 'Debe ser un arreglo JSON.' : 'Debe ser un objeto JSON.'
    })
  }
}

function validateBodyValue(
  raw: unknown,
  field: EndpointInputField,
  issues: InputValidationIssue[]
): void {
  if (field.type === 'string') {
    if (typeof raw !== 'string') issues.push({ field: field.name, message: 'Debe ser texto.' })
    return
  }
  if (field.type === 'number') {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      issues.push({ field: field.name, message: 'Debe ser un número.' })
    }
    return
  }
  if (field.type === 'boolean') {
    if (typeof raw !== 'boolean') issues.push({ field: field.name, message: 'Debe ser booleano.' })
    return
  }
  if (field.type === 'array') {
    if (!Array.isArray(raw)) issues.push({ field: field.name, message: 'Debe ser un arreglo.' })
    return
  }
  if (!isPlainObject(raw)) issues.push({ field: field.name, message: 'Debe ser un objeto.' })
}

/**
 * Valida path/query/headers/body contra el `input` declarativo del endpoint.
 * Aplica valores por defecto y devuelve una copia normalizada de la petición.
 */
export function validateEndpointRequest(
  input: EndpointInput,
  request: EndpointRequestData
): InputValidationResult {
  const issues: InputValidationIssue[] = []
  const normalized: EndpointRequestData = {
    params: { ...request.params },
    query: { ...request.query },
    headers: { ...request.headers },
    body:
      request.body === undefined || request.body === null ? request.body : cloneJson(request.body)
  }

  const bodyFields = input.fields.filter((field) => field.in === 'body')
  let bodyRecord: Record<string, unknown> | null = null
  if (bodyFields.length > 0) {
    if (normalized.body === undefined || normalized.body === null) {
      bodyRecord = {}
      normalized.body = bodyRecord
    } else if (isPlainObject(normalized.body)) {
      bodyRecord = normalized.body as Record<string, unknown>
    } else {
      issues.push({ field: 'body', message: 'El cuerpo debe ser un objeto JSON.' })
    }
  }

  for (const field of input.fields) {
    if (field.in === 'body') {
      if (!bodyRecord) continue
      let raw = bodyRecord[field.name]
      if (raw === undefined && field.default !== undefined) {
        raw = cloneJson(field.default)
        bodyRecord[field.name] = raw
      }
      if (raw === undefined || raw === null) {
        if (field.required) {
          issues.push({ field: field.name, message: 'Campo obligatorio.' })
        }
        continue
      }
      validateBodyValue(raw, field, issues)
      continue
    }

    const container =
      field.in === 'path'
        ? normalized.params
        : field.in === 'query'
          ? normalized.query
          : normalized.headers
    let targetKey = field.name
    if (field.in === 'header') {
      const existing = Object.keys(container).find(
        (key) => key.toLowerCase() === field.name.toLowerCase()
      )
      if (existing) targetKey = existing
    }
    let raw = container[targetKey]
    if ((raw === undefined || raw === '') && field.default !== undefined) {
      raw = defaultToString(field.default)
      container[targetKey] = raw
    }
    if (raw === undefined || raw === '') {
      if (field.required) issues.push({ field: field.name, message: 'Campo obligatorio.' })
      continue
    }
    validateLocationValue(raw, field, issues)
  }

  if (issues.length > 0) return { ok: false, code: 'invalid_input', issues }
  return { ok: true, value: normalized }
}

function sampleValueForField(field: EndpointInputField): DataValue {
  if (field.default !== undefined) return cloneJson(field.default)
  if (field.type === 'number') return 1
  if (field.type === 'boolean') return true
  if (field.type === 'array') return []
  if (field.type === 'object') return {}
  if (field.name.toLowerCase() === 'id') return '1'
  return `ejemplo_${field.name}`
}

function sampleLocationValue(field: EndpointInputField): string {
  return defaultToString(sampleValueForField(field))
}

/** Construye datos de ejemplo a partir del esquema de entrada (drawer Probar). */
export function buildSampleRequest(input: EndpointInput): EndpointRequestData {
  const params: Record<string, string> = {}
  const query: Record<string, string> = {}
  const headers: Record<string, string> = {}
  let body: Record<string, unknown> | null = null

  for (const field of input.fields) {
    if (field.in === 'path') params[field.name] = sampleLocationValue(field)
    else if (field.in === 'query') query[field.name] = sampleLocationValue(field)
    else if (field.in === 'header') headers[field.name] = sampleLocationValue(field)
    else {
      if (!body) body = {}
      body[field.name] = sampleValueForField(field)
    }
  }

  return { params, query, headers, body }
}
