import { z } from 'zod'
import { flowStepSchema } from '@/domain/flows/schema'
import {
  apiMethodSchema,
  apiNameSchema,
  apiSlugSchema,
  endpointInputSchema,
  endpointPathSchema,
  responseConfigSchema
} from './schema'
import type { ApiEndpoint, ApiProject, EndpointInputField, ResponseConfig } from './types'
import type { FlowResponseFormat, FlowStep } from '@/domain/flows/types'
import { slugifyResource } from './crud'

export const API_BUNDLE_KIND = 'nodi-api'
export const API_BUNDLE_VERSION = 1

export const apiExportBundleSchema = z.object({
  kind: z.literal(API_BUNDLE_KIND),
  version: z.literal(API_BUNDLE_VERSION),
  api: z.object({
    name: apiNameSchema,
    slug: apiSlugSchema,
    description: z.string().max(240).default(''),
    corsOrigins: z.array(z.string().min(1)).default(['*']),
    rateLimitPerMin: z.number().int().min(1).max(10_000).default(60)
  }),
  endpoints: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        method: apiMethodSchema,
        path: endpointPathSchema,
        input: endpointInputSchema.default({ fields: [] }),
        steps: z.array(flowStepSchema).default([]),
        response: responseConfigSchema
      })
    )
    .default([])
})

export type ApiExportBundle = z.infer<typeof apiExportBundleSchema>

export type ApiExportSource = Pick<
  ApiProject,
  'name' | 'slug' | 'description' | 'corsOrigins' | 'rateLimitPerMin'
>

/** Construye un bundle portable (sin ids ni fechas) de una API y sus endpoints. */
export function createApiExportBundle(
  api: ApiExportSource,
  endpoints: readonly ApiEndpoint[]
): ApiExportBundle {
  return {
    kind: API_BUNDLE_KIND,
    version: API_BUNDLE_VERSION,
    api: {
      name: api.name,
      slug: api.slug,
      description: api.description,
      corsOrigins: [...api.corsOrigins],
      rateLimitPerMin: api.rateLimitPerMin
    },
    endpoints: endpoints.map((endpoint) => ({
      name: endpoint.name,
      method: endpoint.method,
      path: endpoint.path,
      input: {
        fields: endpoint.input.fields.map((field) => ({
          name: field.name,
          in: field.in,
          type: field.type,
          required: field.required,
          ...(field.default !== undefined ? { default: field.default } : {})
        }))
      },
      steps: endpoint.steps,
      response: endpoint.response
    }))
  }
}

export type ParseApiBundleResult =
  { ok: true; value: ApiExportBundle } | { ok: false; error: string }

export function parseApiExportBundle(text: string): ParseApiBundleResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  const parsed = apiExportBundleSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const where = issue?.path.length ? ` (${issue.path.join('.')})` : ''
    return {
      ok: false,
      error: `Backup de API no válido${where}: ${issue?.message ?? 'estructura incorrecta'}.`
    }
  }
  return { ok: true, value: parsed.data }
}

function toJsonSchemaType(field: EndpointInputField): Record<string, unknown> {
  if (field.type === 'array') return { type: 'array', items: {} }
  if (field.type === 'object') return { type: 'object', additionalProperties: true }
  return { type: field.type }
}

function openApiPath(path: string): string {
  return path.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, '{$1}')
}

function responseMediaType(format: FlowResponseFormat): string {
  if (format === 'json') return 'application/json'
  if (format === 'toml') return 'application/toml'
  if (format === 'xml') return 'application/xml'
  if (format === 'csv') return 'text/csv'
  return 'text/plain'
}

function responseSchema(config: ResponseConfig): Record<string, unknown> {
  if (config.format === 'json') {
    const body = config.body
    if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
      return { type: 'object' }
    }
    if (Array.isArray(body)) return { type: 'array', items: {} }
    return {}
  }
  return { type: 'string' }
}

/** Genera un documento OpenAPI 3.0.3 portable para la API local. */
export function buildOpenApiDocument(
  api: ApiExportSource,
  endpoints: readonly ApiEndpoint[]
): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {}
  endpoints.forEach((endpoint, index) => {
    const path = openApiPath(endpoint.path)
    const operation: Record<string, unknown> = {
      summary: endpoint.name,
      operationId: `${endpoint.method.toLowerCase()}_${endpoint.path
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')}_${index}`,
      tags: ['Nodi API'],
      parameters: endpoint.input.fields
        .filter((field) => field.in !== 'body')
        .map((field) => ({
          name: field.name,
          in: field.in,
          required: field.required,
          schema: toJsonSchemaType(field),
          ...(field.default !== undefined ? { example: field.default } : {})
        })),
      responses: {
        [String(endpoint.response.status)]: {
          description: `Respuesta ${endpoint.response.status} de ${endpoint.name}`,
          content: {
            [responseMediaType(endpoint.response.format)]: {
              schema: responseSchema(endpoint.response),
              ...(endpoint.response.body !== null ? { example: endpoint.response.body } : {})
            }
          }
        }
      }
    }
    const bodyFields = endpoint.input.fields.filter((field) => field.in === 'body')
    if (bodyFields.length > 0) {
      const properties: Record<string, unknown> = {}
      for (const field of bodyFields) properties[field.name] = toJsonSchemaType(field)
      operation.requestBody = {
        required: bodyFields.some((field) => field.required),
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties,
              ...(bodyFields.some((field) => field.required)
                ? {
                    required: bodyFields
                      .filter((field) => field.required)
                      .map((field) => field.name)
                  }
                : {})
            }
          }
        }
      }
    }
    const method = endpoint.method.toLowerCase()
    paths[path] = { ...(paths[path] ?? {}), [method]: operation }
  })

  return {
    openapi: '3.0.3',
    info: {
      title: api.name,
      version: '1.0.0',
      description:
        api.description ||
        'API diseñada en Nodi. En modo local las rutas /api/d/<slug> se ejecutan en el Playground; para publicarla necesitas conectar GitHub/Supabase.'
    },
    servers: [{ url: `/api/d/${api.slug}` }],
    tags: [{ name: 'Nodi API', description: 'Endpoints definidos en Nodi' }],
    paths
  }
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function openApiType(schema: unknown): EndpointInputField['type'] {
  if (!isRecord(schema)) return 'string'
  const raw = Array.isArray(schema.type)
    ? readString(schema.type.find((item) => typeof item === 'string' && item !== 'null'))
    : readString(schema.type)
  if (raw === 'number' || raw === 'integer') return 'number'
  if (raw === 'boolean') return 'boolean'
  if (raw === 'array') return 'array'
  if (raw === 'object') return 'object'
  return 'string'
}

function formatFromMediaType(mediaType: string): FlowResponseFormat {
  const normalized = mediaType.toLowerCase()
  if (normalized.includes('json')) return 'json'
  if (normalized.includes('toml')) return 'toml'
  if (normalized.includes('xml')) return 'xml'
  if (normalized.includes('csv')) return 'csv'
  return 'text'
}

function validFieldName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(name)
}

function parseOpenApiParameters(raw: unknown, fields: EndpointInputField[]): void {
  if (!Array.isArray(raw)) return
  for (const item of raw) {
    if (!isRecord(item)) continue
    const name = readString(item.name).trim()
    const location = readString(item.in)
    if (name.length === 0 || !validFieldName(name)) continue
    if (location !== 'path' && location !== 'query' && location !== 'header') continue
    const field: EndpointInputField = {
      name,
      in: location,
      type: openApiType(item.schema),
      required: item.required === true || location === 'path'
    }
    const example = item.example ?? (isRecord(item.schema) ? item.schema.default : undefined)
    if (
      typeof example === 'string' ||
      typeof example === 'number' ||
      typeof example === 'boolean' ||
      example === null ||
      Array.isArray(example) ||
      isRecord(example)
    ) {
      field.default = example as EndpointInputField['default']
    }
    fields.push(field)
  }
}

function parseOpenApiBody(raw: unknown, fields: EndpointInputField[]): void {
  if (!isRecord(raw)) return
  const content = isRecord(raw.content) ? raw.content : null
  if (!content) return
  const jsonMedia = Object.keys(content).find((key) => key.toLowerCase().includes('json'))
  const media = jsonMedia ? content[jsonMedia] : Object.values(content)[0]
  if (!isRecord(media) || !isRecord(media.schema)) return
  const schema = media.schema
  const properties = isRecord(schema.properties) ? schema.properties : null
  if (!properties) return
  const required = Array.isArray(schema.required)
    ? new Set(schema.required.filter((item): item is string => typeof item === 'string'))
    : new Set<string>()
  for (const [name, property] of Object.entries(properties)) {
    if (!validFieldName(name)) continue
    fields.push({
      name,
      in: 'body',
      type: openApiType(property),
      required: required.has(name)
    })
  }
}

function parseOpenApiOperation(
  operation: UnknownRecord,
  method: string,
  rawPath: string
): {
  name: string
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: string
  input: { fields: EndpointInputField[] }
  steps: FlowStep[]
  response: ResponseConfig
} | null {
  const upper = method.toUpperCase()
  if (upper === 'HEAD' || upper === 'OPTIONS' || upper === 'TRACE') return null
  const fields: EndpointInputField[] = []
  parseOpenApiParameters(operation.parameters, fields)
  parseOpenApiBody(operation.requestBody, fields)

  let status = 200
  let format: FlowResponseFormat = 'json'
  let body: ResponseConfig['body'] = null
  const responses = isRecord(operation.responses) ? operation.responses : null
  if (responses) {
    const keys = Object.keys(responses)
    const statusKey =
      keys.find((key) => /^2\d\d$/.test(key)) ?? keys.find((key) => /^\d{3}$/.test(key))
    if (statusKey) {
      const parsedStatus = Number(statusKey)
      if (Number.isFinite(parsedStatus) && parsedStatus >= 100 && parsedStatus <= 599) {
        status = parsedStatus
        const responseRecord = responses[statusKey]
        if (isRecord(responseRecord) && isRecord(responseRecord.content)) {
          const mediaKeys = Object.keys(responseRecord.content)
          const mediaKey = mediaKeys[0]
          if (mediaKey) {
            format = formatFromMediaType(mediaKey)
            const media = responseRecord.content[mediaKey]
            if (isRecord(media)) {
              const example =
                media.example ?? (isRecord(media.schema) ? media.schema.example : undefined)
              if (
                example !== undefined &&
                (typeof example === 'string' ||
                  typeof example === 'number' ||
                  typeof example === 'boolean' ||
                  example === null ||
                  Array.isArray(example) ||
                  isRecord(example))
              ) {
                body = example as ResponseConfig['body']
              }
            }
          }
        }
      }
    }
  }

  const path = rawPath.replace(/\{([^}]+)\}/g, ':$1')
  const response: ResponseConfig = { status, body, format }
  const steps: FlowStep[] = [
    {
      id: 'respuesta',
      name: 'Responder',
      type: 'response',
      config: { status, body, format }
    }
  ]
  return {
    name: (
      readString(operation.summary) ||
      readString(operation.operationId) ||
      `${upper} ${path}`
    ).slice(0, 120),
    method: upper as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path,
    input: { fields },
    steps,
    response
  }
}

/** Convierte un documento OpenAPI 3.x (JSON) en un bundle de API importable. */
export function parseOpenApiDocument(text: string): ParseApiBundleResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  if (!isRecord(raw) || typeof raw.openapi !== 'string' || !raw.openapi.startsWith('3.')) {
    return { ok: false, error: 'El documento no es OpenAPI 3.x.' }
  }
  const info = isRecord(raw.info) ? raw.info : {}
  const title = readString(info.title).trim() || 'API importada'
  const servers = Array.isArray(raw.servers) ? raw.servers : []
  let slug = ''
  const firstServer = servers[0]
  if (isRecord(firstServer)) {
    const serverUrl = readString(firstServer.url)
    const match = /\/api\/d\/([a-z0-9][a-z0-9-]{2,39})/.exec(serverUrl)
    if (match?.[1]) slug = match[1]
  }
  if (slug.length === 0) slug = slugifyResource(title).slice(0, 40)
  if (slug.length < 3) slug = `${slug || 'api'}-api`.slice(0, 40)

  const endpoints: Array<{
    name: string
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    path: string
    input: { fields: EndpointInputField[] }
    steps: FlowStep[]
    response: ResponseConfig
  }> = []
  const paths = isRecord(raw.paths) ? raw.paths : {}
  const methods = ['get', 'post', 'put', 'patch', 'delete']
  for (const [rawPath, pathItem] of Object.entries(paths)) {
    if (!isRecord(pathItem) || !rawPath.startsWith('/')) continue
    for (const method of methods) {
      const operation = pathItem[method]
      if (!isRecord(operation)) continue
      const parsed = parseOpenApiOperation(operation, method, rawPath)
      if (parsed) endpoints.push(parsed)
    }
  }
  if (endpoints.length === 0) {
    return { ok: false, error: 'El documento OpenAPI no contiene operaciones compatibles.' }
  }
  const bundle = {
    kind: API_BUNDLE_KIND,
    version: API_BUNDLE_VERSION,
    api: {
      name: title.slice(0, 80),
      slug,
      description: readString(info.description).slice(0, 240),
      corsOrigins: ['*'],
      rateLimitPerMin: 60
    },
    endpoints
  }
  const parsed = apiExportBundleSchema.safeParse(bundle)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return {
      ok: false,
      error: `OpenAPI no compatible: ${issue?.message ?? 'estructura incorrecta'}.`
    }
  }
  return { ok: true, value: parsed.data }
}

/** Detecta si el texto es un backup de Nodi o un documento OpenAPI 3.x. */
export function parseApiDocument(text: string): ParseApiBundleResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  if (isRecord(raw) && typeof raw.openapi === 'string') {
    return parseOpenApiDocument(text)
  }
  return parseApiExportBundle(text)
}
