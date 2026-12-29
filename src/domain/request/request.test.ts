import { describe, expect, it } from 'vitest'
import {
  buildVariables,
  createDefaultEnvironment,
  createDefaultRequest,
  detectResponseFormat,
  environmentSchema,
  interpolateRequest,
  interpolateString,
  listRequestVariables,
  responseToNode,
  savedRequestSchema,
  suggestResponseNodeName,
  toVariablesMap,
  type Environment,
  type SavedRequest
} from './index'

function sampleRequest(overrides: Partial<SavedRequest> = {}): SavedRequest {
  return {
    id: 'req-1',
    name: 'Obtener pedidos',
    method: 'GET',
    url: '{{baseUrl}}/pedidos/{{id}}',
    params: [
      { key: 'estado', value: '{{estado}}', enabled: true },
      { key: 'off', value: '{{ignorada}}', enabled: false }
    ],
    headers: [
      { key: 'Authorization', value: 'Bearer {{token}}', enabled: true },
      { key: 'X-Vacio', value: '{{falta}}', enabled: true }
    ],
    body: { type: 'json', content: '{"quien":"{{usuario}}"}' },
    auth: { type: 'bearer', token: '{{token}}' },
    ...overrides
  }
}

describe('interpolación de variables', () => {
  it('sustituye variables con y sin espacios y conserva las que faltan', () => {
    const result = interpolateString('Hola {{ nombre }}, bienvenido a {{sitio}} ({{falta}})', {
      nombre: 'Ana',
      sitio: 'Nodi'
    })
    expect(result.text).toBe('Hola Ana, bienvenido a Nodi ({{falta}})')
    expect(result.missing).toEqual(['falta'])
  })

  it('deduplica variables faltantes y no interpola recursivamente', () => {
    const result = interpolateString('{{a}} {{a}} {{b}}', { b: '{{a}}' })
    expect(result.text).toBe('{{a}} {{a}} {{a}}')
    expect(result.missing).toEqual(['a'])
  })

  it('soporta nombres con puntos o guiones y valores con caracteres especiales', () => {
    const result = interpolateString('{{api.key}} {{mi-var}} {{x}}', {
      'api.key': 'abc',
      'mi-var': 'valor',
      x: '$& $1 $$'
    })
    expect(result.text).toBe('abc valor $& $1 $$')
    expect(result.missing).toEqual([])
  })

  it('convierte variables de entorno, ignora deshabilitadas y permite override de sesión', () => {
    const environment: Environment = {
      id: 'env-1',
      name: 'Local',
      variables: [
        { key: 'baseUrl', value: 'https://api.dev', enabled: true },
        { key: 'token', value: 'del-entorno', enabled: true },
        { key: 'apagada', value: 'x', enabled: false },
        { key: '', value: 'ignorada', enabled: true }
      ]
    }
    expect(toVariablesMap(environment.variables)).toEqual({
      baseUrl: 'https://api.dev',
      token: 'del-entorno'
    })
    expect(buildVariables(environment, { token: 'de-sesion' })).toEqual({
      baseUrl: 'https://api.dev',
      token: 'de-sesion'
    })
    expect(buildVariables(null, { a: 'b' })).toEqual({ a: 'b' })
  })
})

describe('interpolateRequest', () => {
  it('interpola URL, params, headers, body y auth sin mutar la petición', () => {
    const request = sampleRequest()
    const snapshot = JSON.stringify(request)
    const { request: resolved, missing } = interpolateRequest(request, {
      baseUrl: 'https://api.dev',
      id: '42',
      estado: 'pagado',
      token: 'secreto',
      usuario: 'ana'
    })

    expect(resolved.url).toBe('https://api.dev/pedidos/42')
    expect(resolved.params[0]).toEqual({ key: 'estado', value: 'pagado', enabled: true })
    expect(resolved.params[1]).toEqual({ key: 'off', value: '{{ignorada}}', enabled: false })
    expect(resolved.headers[0]?.value).toBe('Bearer secreto')
    expect(resolved.headers[1]?.value).toBe('{{falta}}')
    expect(resolved.body).toEqual({ type: 'json', content: '{"quien":"ana"}' })
    expect(resolved.auth).toEqual({ type: 'bearer', token: 'secreto' })
    expect(missing).toEqual(['falta'])
    expect(JSON.stringify(request)).toBe(snapshot)
  })

  it('interpola auth basic y apiKey', () => {
    const basic = interpolateRequest(
      sampleRequest({
        auth: { type: 'basic', username: '{{user}}', password: '{{pass}}' }
      }),
      { user: 'ana', pass: '123' }
    ).request
    expect(basic.auth).toEqual({ type: 'basic', username: 'ana', password: '123' })

    const apiKey = interpolateRequest(
      sampleRequest({
        auth: { type: 'apiKey', key: '{{header}}', value: '{{key}}', in: 'header' }
      }),
      { header: 'x-api-key', key: 'k-1' }
    ).request
    expect(apiKey.auth).toEqual({
      type: 'apiKey',
      key: 'x-api-key',
      value: 'k-1',
      in: 'header'
    })

    const none = interpolateRequest(sampleRequest({ auth: { type: 'none' } }), {})
    expect(none.request.auth).toEqual({ type: 'none' })
  })

  it('recoge todas las variables usadas en la petición', () => {
    const names = listRequestVariables(
      sampleRequest({
        auth: { type: 'basic', username: '{{user}}', password: '{{pass}}' }
      })
    )
    expect(new Set(names)).toEqual(
      new Set(['baseUrl', 'id', 'estado', 'ignorada', 'token', 'falta', 'usuario', 'user', 'pass'])
    )
  })
})

describe('responseToNode y detección de formato', () => {
  it('detecta formatos por Content-Type y por el cuerpo', () => {
    expect(detectResponseFormat('application/json; charset=utf-8', '')).toBe('json')
    expect(detectResponseFormat('application/problem+json', '')).toBe('json')
    expect(detectResponseFormat('application/xml', '')).toBe('xml')
    expect(detectResponseFormat('text/xml; charset=utf-8', '')).toBe('xml')
    expect(detectResponseFormat('text/csv', '')).toBe('csv')
    expect(detectResponseFormat('application/toml', '')).toBe('toml')
    expect(detectResponseFormat('text/plain', ' {"a":1}')).toBe('json')
    expect(detectResponseFormat('text/plain', '<root/>')).toBe('xml')
    expect(detectResponseFormat(null, 'hola')).toBeNull()
    expect(detectResponseFormat(undefined, '')).toBeNull()
  })

  it('convierte respuestas JSON, XML, CSV y TOML en árbol canónico', () => {
    const json = responseToNode({
      body: '{"ok":true,"items":[1,2]}',
      contentType: 'application/json',
      url: 'https://api.ejemplo.dev/pedidos',
      index: 2
    })
    expect(json.ok).toBe(true)
    if (json.ok) {
      expect(json.format).toBe('json')
      expect(json.data).toEqual({ ok: true, items: [1, 2] })
      expect(json.warnings).toEqual([])
      expect(json.suggestedName).toBe('respuesta_api_ejemplo_dev_2')
    }

    const xml = responseToNode({
      body: '<producto id="1"><nombre>Teclado</nombre></producto>',
      contentType: 'application/xml',
      url: 'https://shop.dev/p/1'
    })
    expect(xml.ok).toBe(true)
    if (xml.ok) {
      expect(xml.format).toBe('xml')
      expect(xml.data).toEqual({ '@id': '1', nombre: 'Teclado' })
      expect(xml.warnings[0]?.code).toBe('xml_tipos_como_texto')
      expect(xml.suggestedName).toBe('respuesta_shop_dev_1')
    }

    const csv = responseToNode({
      body: 'id,nombre,activo\n1,Ana,true\n2,Luis,false',
      contentType: 'text/csv',
      url: 'https://datos.dev/usuarios.csv'
    })
    expect(csv.ok).toBe(true)
    if (csv.ok) {
      expect(csv.data).toEqual([
        { id: 1, nombre: 'Ana', activo: true },
        { id: 2, nombre: 'Luis', activo: false }
      ])
    }

    const toml = responseToNode({
      body: 'host = "api.dev"\nport = 8443\n[db]\nname = "nodi"',
      format: 'toml'
    })
    expect(toml.ok).toBe(true)
    if (toml.ok) {
      expect(toml.data).toEqual({ host: 'api.dev', port: 8443, db: { name: 'nodi' } })
    }
  })

  it('devuelve errores tipados si no detecta el formato o el cuerpo es inválido', () => {
    const unknown = responseToNode({ body: 'texto suelto', contentType: 'text/plain' })
    expect(unknown.ok).toBe(false)
    if (!unknown.ok) expect(unknown.error.code).toBe('formato_no_detectado')

    const invalidJson = responseToNode({ body: '{ roto', contentType: 'application/json' })
    expect(invalidJson.ok).toBe(false)
    if (!invalidJson.ok) expect(invalidJson.error.code).toBe('json_invalido')

    const invalidXml = responseToNode({ body: '<a/><b/>', contentType: 'application/xml' })
    expect(invalidXml.ok).toBe(false)
    if (!invalidXml.ok) expect(invalidXml.error.code).toBe('xml_invalido')
  })

  it('sugiere nombres seguros y limitados', () => {
    expect(suggestResponseNodeName('https://API.Ejemplo.dev:8443/v1/pedidos', 3)).toBe(
      'respuesta_api_ejemplo_dev_3'
    )
    expect(suggestResponseNodeName('no-es-url', 0)).toBe('respuesta_api_1')
    expect(suggestResponseNodeName('', 1)).toBe('respuesta_api_1')
    expect(suggestResponseNodeName(`https://${'a'.repeat(80)}.dev`, 1).length).toBeLessThanOrEqual(
      120
    )
  })
})

describe('schemas de peticiones y entornos', () => {
  it('valida una petición por defecto y rechaza métodos o auth inválidos', () => {
    const base = { ...createDefaultRequest(), id: 'req-1' }
    expect(savedRequestSchema.safeParse(base).success).toBe(true)
    expect(savedRequestSchema.safeParse({ ...base, method: 'TRACE' }).success).toBe(false)
    expect(savedRequestSchema.safeParse({ ...base, auth: { type: 'otra' } }).success).toBe(false)
    expect(savedRequestSchema.safeParse({ ...base, name: '   ' }).success).toBe(false)
    expect(
      savedRequestSchema.safeParse({
        ...base,
        auth: { type: 'apiKey', key: 'x-key', value: 'v', in: 'header' }
      }).success
    ).toBe(true)
    expect(
      savedRequestSchema.safeParse({
        ...base,
        auth: { type: 'apiKey', key: 'x-key', value: 'v', in: 'body' }
      }).success
    ).toBe(false)
  })

  it('valida entornos y variables', () => {
    const environment = { ...createDefaultEnvironment('Local'), id: 'env-1' }
    expect(environmentSchema.safeParse(environment).success).toBe(true)
    expect(
      environmentSchema.safeParse({
        ...environment,
        variables: [{ key: 'baseUrl', value: 'https://api.dev', enabled: true, secret: false }]
      }).success
    ).toBe(true)
    expect(
      environmentSchema.safeParse({
        ...environment,
        variables: [{ key: '', value: 'x', enabled: true }]
      }).success
    ).toBe(false)
  })
})
