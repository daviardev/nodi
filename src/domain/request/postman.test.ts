import { describe, expect, it } from 'vitest'
import { buildPostmanRequestsCollection, parsePostmanCollection } from './postman'

const collection = {
  info: {
    name: 'Colección demo',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
  },
  item: [
    {
      name: 'Pedidos',
      item: [
        {
          name: 'Crear pedido',
          request: {
            method: 'POST',
            header: [
              { key: 'X-Token', value: 'abc' },
              { key: 'X-Off', value: 'no', disabled: true }
            ],
            body: { mode: 'raw', raw: '{"cliente":"Ana"}', options: { raw: { language: 'json' } } },
            url: { raw: 'https://api.ejemplo.dev/pedidos?estado=abierto' },
            auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}' }] }
          }
        }
      ]
    },
    {
      name: 'Listar',
      request: {
        method: 'get',
        url: {
          protocol: 'https',
          host: ['api', 'ejemplo', 'dev'],
          path: ['pedidos'],
          query: [{ key: 'limite', value: '10' }]
        }
      }
    },
    {
      name: 'Formulario',
      request: {
        method: 'PUT',
        header: [],
        body: {
          mode: 'urlencoded',
          urlencoded: [
            { key: 'campo', value: 'valor' },
            { key: 'fuera', value: 'x', disabled: true }
          ]
        },
        url: 'https://api.ejemplo.dev/pedidos/1'
      }
    }
  ]
}

describe('importar y exportar colecciones Postman', () => {
  it('convierte una colección v2.1 en peticiones guardables con carpetas', () => {
    const parsed = parsePostmanCollection(JSON.stringify(collection))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.name).toBe('Colección demo')
    expect(parsed.value.requests).toHaveLength(3)
    const [create, list, form] = parsed.value.requests
    expect(create).toMatchObject({
      name: 'Crear pedido',
      method: 'POST',
      url: 'https://api.ejemplo.dev/pedidos',
      folder: 'Pedidos',
      auth: { type: 'bearer', token: '{{token}}' }
    })
    expect(create?.headers).toEqual([{ key: 'X-Token', value: 'abc', enabled: true }])
    expect(create?.params).toEqual([{ key: 'estado', value: 'abierto', enabled: true }])
    expect(create?.body).toEqual({ type: 'json', content: '{\n  "cliente": "Ana"\n}' })
    expect(list).toMatchObject({
      name: 'Listar',
      method: 'GET',
      url: 'https://api.ejemplo.dev/pedidos',
      folder: null
    })
    expect(list?.params).toEqual([{ key: 'limite', value: '10', enabled: true }])
    expect(form).toMatchObject({
      method: 'PUT',
      body: { type: 'form', content: 'campo=valor' }
    })
  })

  it('rechaza JSON inválido, esquemas ajenos y colecciones vacías', () => {
    expect(parsePostmanCollection('{ roto')).toMatchObject({ ok: false })
    expect(
      parsePostmanCollection(
        JSON.stringify({
          info: { name: 'x', schema: 'https://example.com/other.json' },
          item: []
        })
      ).ok
    ).toBe(false)
    expect(parsePostmanCollection(JSON.stringify({ info: { name: 'x' }, item: [] })).ok).toBe(false)
    expect(parsePostmanCollection(JSON.stringify([])).ok).toBe(false)
  })

  it('exporta peticiones agrupadas por carpeta y se pueden reimportar', () => {
    const exported = buildPostmanRequestsCollection(
      [
        {
          name: 'Uno',
          method: 'GET',
          url: 'https://api.ejemplo.dev/a',
          params: [{ key: 'q', value: '1', enabled: true }],
          headers: [{ key: 'Accept', value: 'application/json', enabled: true }],
          body: { type: 'none', content: '' },
          auth: { type: 'apiKey', key: 'x-api-key', value: '{{key}}', in: 'header' },
          folder: 'Grupo'
        },
        {
          name: 'Dos',
          method: 'POST',
          url: 'https://api.ejemplo.dev/b',
          params: [],
          headers: [],
          body: { type: 'json', content: '{"a":1}' },
          auth: { type: 'basic', username: 'ana', password: 'secreta' },
          folder: null
        }
      ],
      'Mi colección'
    ) as {
      info: { schema: string; name: string }
      item: Array<{ name: string; item: unknown[] }>
    }
    expect(exported.info.schema).toContain('collection/v2.1.0')
    expect(exported.item.map((group) => group.name)).toEqual(['Grupo', 'Sin carpeta'])
    expect(exported.item[0]?.item).toHaveLength(1)
    const reparsed = parsePostmanCollection(JSON.stringify(exported))
    expect(reparsed.ok).toBe(true)
    if (!reparsed.ok) return
    expect(reparsed.value.requests).toHaveLength(2)
    expect(reparsed.value.requests[0]).toMatchObject({
      method: 'GET',
      folder: 'Grupo',
      params: [{ key: 'q', value: '1', enabled: true }],
      auth: { type: 'apiKey', key: 'x-api-key', value: '{{key}}', in: 'header' }
    })
    expect(reparsed.value.requests[1]).toMatchObject({
      method: 'POST',
      body: { type: 'json', content: '{\n  "a": 1\n}' },
      auth: { type: 'basic', username: 'ana', password: 'secreta' }
    })
  })
})
