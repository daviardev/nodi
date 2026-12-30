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
import type { FlowResponseFormat } from '@/domain/flows/types'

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
