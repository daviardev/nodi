import { describe, expect, it } from 'vitest'
import { parseCurlCommand, tokenizeShell } from './curl'
import { buildCurlSnippet, buildFetchSnippet, buildJsSnippet } from './snippets'

describe('snippets de petición', () => {
  const request = {
    method: 'POST',
    url: 'https://api.ejemplo.dev/items?q=hola',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer abc' },
    body: '{"nombre":"Ana"}'
  }

  it('genera curl con comillas seguras para comillas simples', () => {
    const snippet = buildCurlSnippet({
      ...request,
      body: `{"nombre":"O'Hara"}`
    })
    expect(snippet).toContain("curl -X POST 'https://api.ejemplo.dev/items?q=hola'")
    expect(snippet).toContain("-H 'Content-Type: application/json'")
    expect(snippet).toContain("-H 'Authorization: Bearer abc'")
    expect(snippet).toContain("'{\"nombre\":\"O'\\''Hara\"}'")
  })

  it('genera fetch y JavaScript equivalentes', () => {
    const fetchSnippet = buildFetchSnippet(request)
    expect(fetchSnippet).toContain('await fetch("https://api.ejemplo.dev/items?q=hola"')
    expect(fetchSnippet).toContain('"method": "POST"')
    expect(fetchSnippet).toContain('"Authorization": "Bearer abc"')
    expect(fetchSnippet).toContain('"body": "{\\"nombre\\":\\"Ana\\"}"')
    expect(fetchSnippet).toContain('await response.json()')

    const jsSnippet = buildJsSnippet(request)
    expect(jsSnippet).toContain('async function main()')
    expect(jsSnippet).toContain('main().catch(console.error)')
  })

  it('omite cuerpo y headers cuando no existen', () => {
    const simple = buildCurlSnippet({ method: 'GET', url: 'https://api.dev', headers: {} })
    expect(simple).toBe("curl -X GET 'https://api.dev'")
    expect(buildFetchSnippet({ method: 'GET', url: 'https://api.dev', headers: {} })).not.toContain(
      'headers'
    )
  })
})

describe('parseCurlCommand', () => {
  it('tokeniza comillas, escapes y continuación de línea', () => {
    expect(tokenizeShell(`curl -H 'A: 1' \\\n --data "x y" https://a.dev`)).toEqual([
      'curl',
      '-H',
      'A: 1',
      '--data',
      'x y',
      'https://a.dev'
    ])
    expect(tokenizeShell(`curl 'sin cerrar`)).toEqual([])
  })

  it('convierte un curl POST con headers, JSON y auth básica', () => {
    const result = parseCurlCommand(
      `curl -X POST 'https://api.ejemplo.dev/items?a=1' \\\n -H 'Content-Type: application/json' -H "X-Test: hola" -u ana:secreto -d '{"nombre":"Ana"}'`
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toMatchObject({
      method: 'POST',
      url: 'https://api.ejemplo.dev/items?a=1',
      body: { type: 'json', content: '{"nombre":"Ana"}' },
      auth: { type: 'basic', username: 'ana', password: 'secreto' }
    })
    expect(result.value.headers).toEqual([
      { key: 'Content-Type', value: 'application/json', enabled: true },
      { key: 'X-Test', value: 'hola', enabled: true }
    ])
    expect(result.value.name).toContain('api.ejemplo.dev')
  })

  it('detecta método por defecto POST con datos, formulario y URL sin esquema', () => {
    const form = parseCurlCommand(
      `curl api.ejemplo.dev/login -H 'Content-Type: application/x-www-form-urlencoded' -d user=ana -d pass=123`
    )
    expect(form.ok).toBe(true)
    if (!form.ok) return
    expect(form.value.method).toBe('POST')
    expect(form.value.url).toBe('https://api.ejemplo.dev/login')
    expect(form.value.body).toEqual({ type: 'form', content: 'user=ana&pass=123' })

    const get = parseCurlCommand('curl --url /api/d/demo/pedidos --request GET')
    expect(get.ok && get.value.method).toBe('GET')
    expect(get.ok && get.value.url).toBe('/api/d/demo/pedidos')
  })

  it('rechaza comandos inválidos', () => {
    expect(parseCurlCommand('').ok).toBe(false)
    expect(parseCurlCommand('wget https://api.dev').ok).toBe(false)
    expect(parseCurlCommand('curl -X POST').ok).toBe(false)
    expect(parseCurlCommand('curl -d').ok).toBe(false)
    expect(parseCurlCommand('curl "https://api.dev').ok).toBe(false)
  })
})
