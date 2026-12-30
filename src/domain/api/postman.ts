import { buildSampleRequest } from './input'
import type { ApiEndpoint, ApiProject } from './types'

type ApiSource = Pick<ApiProject, 'name' | 'slug' | 'description'>

/** Genera una colección Postman 2.1 portable con ejemplos de petición. */
export function buildPostmanCollection(
  api: ApiSource,
  endpoints: readonly ApiEndpoint[]
): Record<string, unknown> {
  return {
    info: {
      name: api.name,
      description:
        api.description ||
        'Colección generada por Nodi. En local las rutas /api/d/<slug> se ejecutan en el Playground; configúralas en tu servidor al publicar.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    variable: [{ key: 'baseUrl', value: `/api/d/${api.slug}` }],
    item: endpoints.map((endpoint) => {
      const sample = buildSampleRequest(endpoint.input)
      const bodyFields = endpoint.input.fields.filter((field) => field.in === 'body')
      const header = Object.entries(sample.headers).map(([key, value]) => ({
        key,
        value,
        type: 'text'
      }))
      const query = Object.entries(sample.query).map(([key, value]) => ({ key, value }))
      const path = endpoint.path.split('/').filter(Boolean)
      const request: Record<string, unknown> = {
        method: endpoint.method,
        header,
        url: {
          raw: `{{baseUrl}}${endpoint.path}`,
          host: ['{{baseUrl}}'],
          path
        }
      }
      if (query.length > 0) {
        ;(request.url as Record<string, unknown>).query = query
      }
      if (bodyFields.length > 0 && endpoint.method !== 'GET') {
        const bodyValue = sample.body === undefined || sample.body === null ? {} : sample.body
        const raw = typeof bodyValue === 'string' ? bodyValue : JSON.stringify(bodyValue, null, 2)
        request.body = { mode: 'raw', raw, options: { raw: { language: 'json' } } }
        if (!header.some((item) => item.key.toLowerCase() === 'content-type')) {
          header.push({ key: 'Content-Type', value: 'application/json', type: 'text' })
        }
      }
      return { name: endpoint.name, request, response: [] }
    })
  }
}
