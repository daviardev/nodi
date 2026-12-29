import { describe, expect, it, vi } from 'vitest'
import {
  MAX_RESPONSE_BODY_CHARS,
  encodeBase64Utf8,
  executeRequest,
  prepareRequest
} from './request-runner'
import type { SavedRequest } from '@/domain/request/types'

function request(overrides: Partial<SavedRequest> = {}): SavedRequest {
  return {
    id: 'r1',
    name: 'Test',
    method: 'GET',
    url: 'https://api.dev/items',
    params: [],
    headers: [],
    body: { type: 'none', content: '' },
    auth: { type: 'none' },
    ...overrides
  }
}

describe('prepareRequest', () => {
  it('interpola, añade params/headers y auth bearer', () => {
    const prepared = prepareRequest(
      request({
        url: '{{baseUrl}}/items/{{id}}?fijo=1',
        params: [
          { key: 'estado', value: '{{estado}}', enabled: true },
          { key: 'off', value: 'x', enabled: false },
          { key: 'vacío', value: 'y', enabled: true },
          { key: ' ', value: 'z', enabled: true }
        ],
        headers: [
          { key: 'X-Token', value: '{{token}}', enabled: true },
          { key: 'X-Off', value: 'no', enabled: false }
        ],
        auth: { type: 'bearer', token: '{{token}}' }
      }),
      { baseUrl: 'https://api.dev', id: '42', estado: 'nuevo', token: 'abc' }
    )
    expect(prepared.ok).toBe(true)
    if (!prepared.ok) return
    expect(prepared.value.url).toBe('https://api.dev/items/42?fijo=1&estado=nuevo&vac%C3%ADo=y')
    expect(prepared.value.headers).toEqual({
      'X-Token': 'abc',
      Authorization: 'Bearer abc'
    })
    expect(prepared.value.body).toBeUndefined()
    expect(prepared.value.missing).toEqual([])
  })

  it('soporta URL relativa con base y basic/apiKey auth (header y query)', () => {
    const relative = prepareRequest(
      request({ url: '/api/items', auth: { type: 'basic', username: 'ana', password: 'ñ' } }),
      {},
      { baseUrl: 'http://localhost:4321' }
    )
    expect(relative.ok).toBe(true)
    if (relative.ok) {
      expect(relative.value.url).toBe('http://localhost:4321/api/items')
      expect(relative.value.headers.Authorization).toBe(`Basic ${encodeBase64Utf8('ana:ñ')}`)
    }

    const queryApiKey = prepareRequest(
      request({
        url: 'https://api.dev/items',
        params: [{ key: 'page', value: '2', enabled: true }],
        auth: { type: 'apiKey', key: 'api_key', value: 'k1', in: 'query' }
      }),
      {}
    )
    expect(queryApiKey.ok && queryApiKey.value.url).toBe('https://api.dev/items?page=2&api_key=k1')

    const headerApiKey = prepareRequest(
      request({
        auth: { type: 'apiKey', key: 'x-api-key', value: 'k1', in: 'header' },
        headers: [{ key: 'x-api-key', value: 'vieja', enabled: true }]
      }),
      {}
    )
    expect(headerApiKey.ok && headerApiKey.value.headers['x-api-key']).toBe('k1')
  })

  it('prepara body y Content-Type por defecto según tipo solo si el método lo permite', () => {
    const postJson = prepareRequest(
      request({
        method: 'POST',
        body: { type: 'json', content: '{"a":1}' }
      }),
      {}
    )
    expect(postJson.ok && postJson.value.body).toBe('{"a":1}')
    expect(postJson.ok && postJson.value.headers['Content-Type']).toBe('application/json')

    const custom = prepareRequest(
      request({
        method: 'PUT',
        body: { type: 'text', content: 'hola' },
        headers: [{ key: 'content-type', value: 'text/custom', enabled: true }]
      }),
      {}
    )
    expect(custom.ok && custom.value.headers['content-type']).toBe('text/custom')
    expect(custom.ok && custom.value.headers['Content-Type']).toBeUndefined()

    const form = prepareRequest(
      request({ method: 'PATCH', body: { type: 'form', content: 'a=1&b=2' } }),
      {}
    )
    expect(form.ok && form.value.headers['Content-Type']).toBe('application/x-www-form-urlencoded')
    expect(form.ok && form.value.body).toBe('a=1&b=2')

    const getBody = prepareRequest(
      request({ method: 'GET', body: { type: 'json', content: '{"a":1}' } }),
      {}
    )
    expect(getBody.ok && getBody.value.body).toBeUndefined()
    expect(getBody.ok && getBody.value.headers['Content-Type']).toBeUndefined()

    const none = prepareRequest(request({ method: 'POST' }), {})
    expect(none.ok && none.value.body).toBeUndefined()
  })

  it('conserva variables faltantes y rechaza URLs vacías o inválidas', () => {
    const missing = prepareRequest(
      request({
        url: 'https://{{host}}/x',
        headers: [{ key: 'X', value: '{{v}}', enabled: true }]
      }),
      {}
    )
    expect(missing.ok && missing.value.url).toBe('https://{{host}}/x')
    expect(missing.ok && missing.value.missing).toEqual(['host', 'v'])

    const empty = prepareRequest(request({ url: '   ' }), {})
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.error.code).toBe('empty_url')

    const noScheme = prepareRequest(request({ url: 'api.dev/items' }), {})
    expect(noScheme.ok).toBe(false)
    if (!noScheme.ok) expect(noScheme.error.code).toBe('invalid_url')

    const ftp = prepareRequest(request({ url: 'ftp://api.dev/x' }), {})
    expect(ftp.ok).toBe(false)
    if (!ftp.ok) expect(ftp.error.code).toBe('invalid_url')

    const relativeNoBase = prepareRequest(request({ url: '/x' }), {}, {})
    // En Node no hay location: una relativa sin base debe fallar.
    if (typeof globalThis.location === 'undefined') {
      expect(relativeNoBase.ok).toBe(false)
    }

    const bad = prepareRequest(request({ url: 'https://exa mple.com' }), {})
    expect(bad.ok).toBe(false)
  })
})

describe('executeRequest', () => {
  it('devuelve estado, headers, tiempo, bytes y trunca respuestas grandes', async () => {
    const fakeFetch = vi.fn(async () => {
      return new Response('{"ok":true}', {
        status: 201,
        statusText: 'Created',
        headers: { 'content-type': 'application/json', 'x-demo': '1' }
      })
    })
    let clock = 100
    const result = await executeRequest(
      {
        url: 'https://api.dev/x',
        method: 'POST',
        headers: {},
        body: '{}',
        missing: []
      },
      { fetchImpl: fakeFetch as unknown as typeof fetch, now: () => (clock += 25) }
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.status).toBe(201)
    expect(result.value.statusText).toBe('Created')
    expect(result.value.responseOk).toBe(true)
    expect(result.value.bodyText).toBe('{"ok":true}')
    expect(result.value.bodyBytes).toBe(11)
    expect(result.value.truncated).toBe(false)
    expect(result.value.contentType).toBe('application/json')
    expect(result.value.headersRecord['x-demo']).toBe('1')
    expect(result.value.headers).toEqual(expect.arrayContaining([{ key: 'x-demo', value: '1' }]))
    expect(result.value.durationMs).toBe(25)
    expect(fakeFetch).toHaveBeenCalledWith('https://api.dev/x', {
      method: 'POST',
      headers: {},
      body: '{}',
      signal: undefined
    })
  })

  it('trunca el cuerpo mostrado por encima del límite pero conserva el tamaño real', async () => {
    const longText = 'x'.repeat(100)
    const fakeFetch = vi.fn(async () => new Response(longText, { status: 200 }))
    const result = await executeRequest(
      { url: 'https://api.dev/x', method: 'GET', headers: {}, body: undefined, missing: [] },
      { fetchImpl: fakeFetch as unknown as typeof fetch, maxDisplayChars: 10 }
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.truncated).toBe(true)
    expect(result.value.bodyText).toHaveLength(10)
    expect(result.value.bodyBytes).toBe(100)
    expect(MAX_RESPONSE_BODY_CHARS).toBe(200_000)
  })

  it('distingue cancelación de error de red', async () => {
    const abortError = Object.assign(new Error('abortado'), { name: 'AbortError' })
    const aborted = await executeRequest(
      { url: 'https://api.dev/x', method: 'GET', headers: {}, body: undefined, missing: [] },
      {
        fetchImpl: (async () => {
          throw abortError
        }) as unknown as typeof fetch
      }
    )
    expect(aborted.ok).toBe(false)
    if (!aborted.ok) expect(aborted.error.kind).toBe('aborted')

    const controller = new AbortController()
    controller.abort()
    const signalAborted = await executeRequest(
      { url: 'https://api.dev/x', method: 'GET', headers: {}, body: undefined, missing: [] },
      {
        signal: controller.signal,
        fetchImpl: (async () => {
          throw new Error('cualquiera')
        }) as unknown as typeof fetch
      }
    )
    expect(signalAborted.ok).toBe(false)
    if (!signalAborted.ok) expect(signalAborted.error.kind).toBe('aborted')

    const failed = await executeRequest(
      { url: 'https://api.dev/x', method: 'GET', headers: {}, body: undefined, missing: [] },
      {
        fetchImpl: (async () => {
          throw new TypeError('Failed to fetch')
        }) as unknown as typeof fetch
      }
    )
    expect(failed.ok).toBe(false)
    if (!failed.ok) {
      expect(failed.error.kind).toBe('network')
      expect(failed.error.message).toContain('Failed to fetch')
    }
  })
})
