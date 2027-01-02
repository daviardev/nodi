import { describe, expect, it } from 'vitest'
import { parseHarRequests } from './har'

const har = {
  log: {
    entries: [
      {
        _resourceType: 'fetch',
        request: {
          method: 'POST',
          url: 'https://api.ejemplo.dev/v1/items?page=2',
          headers: [
            { name: ':authority', value: 'api.ejemplo.dev' },
            { name: 'Content-Type', value: 'application/json' },
            { name: 'content-length', value: '12' }
          ],
          queryString: [{ name: 'page', value: '2' }],
          postData: { mimeType: 'application/json', text: '{"nombre":"Ana"}' }
        }
      },
      {
        _resourceType: 'image',
        request: { method: 'GET', url: 'https://api.ejemplo.dev/logo.png' }
      },
      {
        request: { method: 'GET', url: 'https://cdn.ejemplo.dev/app.js' }
      },
      {
        _resourceType: 'xhr',
        request: { method: 'GET', url: 'https://api.ejemplo.dev/v1/health' }
      },
      {
        _resourceType: 'fetch',
        request: { method: 'POST', url: 'https://api.ejemplo.dev/v1/items?page=2' }
      }
    ]
  }
}

describe('importar HAR', () => {
  it('convierte peticiones XHR/fetch en SavedRequest con host como carpeta', () => {
    const result = parseHarRequests(JSON.stringify(har))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(2)
    expect(result.value[0]).toMatchObject({
      name: 'POST api.ejemplo.dev/v1/items',
      method: 'POST',
      url: 'https://api.ejemplo.dev/v1/items',
      folder: 'api.ejemplo.dev',
      params: [{ key: 'page', value: '2', enabled: true }],
      body: { type: 'json', content: '{"nombre":"Ana"}' },
      auth: { type: 'none' }
    })
    expect(result.value[0]?.headers).toEqual([
      { key: 'Content-Type', value: 'application/json', enabled: true }
    ])
    expect(result.value[1]).toMatchObject({
      method: 'GET',
      url: 'https://api.ejemplo.dev/v1/health'
    })
  })

  it('soporta form params, data URLs y rechaza HAR inválidos', () => {
    const formHar = {
      log: {
        entries: [
          {
            _resourceType: 'xhr',
            request: {
              method: 'POST',
              url: 'https://api.ejemplo.dev/form',
              postData: {
                mimeType: 'application/x-www-form-urlencoded',
                params: [
                  { name: 'a', value: '1' },
                  { name: 'b', value: 'dos' }
                ]
              }
            }
          },
          {
            _resourceType: 'xhr',
            request: {
              method: 'POST',
              url: 'https://api.ejemplo.dev/data',
              postData: { mimeType: 'text/plain', text: 'data:text/plain;base64,aG9sYQ==' }
            }
          }
        ]
      }
    }
    const result = parseHarRequests(JSON.stringify(formHar))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value[0]?.body).toEqual({ type: 'form', content: 'a=1&b=dos' })
      expect(result.value[1]?.body).toEqual({ type: 'text', content: 'hola' })
    }
    expect(parseHarRequests('no-json')).toEqual({
      ok: false,
      error: 'El archivo HAR no es un JSON válido.'
    })
    expect(parseHarRequests('{}')).toEqual({
      ok: false,
      error: 'El archivo no tiene la estructura de un HAR (log.entries).'
    })
    expect(parseHarRequests(JSON.stringify({ log: { entries: [] } }))).toEqual({
      ok: false,
      error: 'El HAR no contiene peticiones XHR/fetch compatibles.'
    })
  })
})
