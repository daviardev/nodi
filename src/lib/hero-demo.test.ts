import { describe, expect, it } from 'vitest'
import {
  DEMO_FORMAT_META,
  DEMO_NODES,
  createDemoData,
  formatDemoData,
  type DemoValue
} from './hero-demo'

const apiConfig = DEMO_NODES['api-config'].data
const endpoints = DEMO_NODES.endpoints.data

function expectOk(result: ReturnType<typeof formatDemoData>) {
  if (!result.ok) throw new Error(`Se esperaba éxito: ${result.error.message}`)
  return result
}

function expectError(result: ReturnType<typeof formatDemoData>) {
  if (result.ok) throw new Error('Se esperaba un error de formato')
  return result.error
}

describe('hero-demo: serializadores', () => {
  it('serializa JSON válido y preserva los datos', () => {
    const result = expectOk(formatDemoData(apiConfig, 'json'))
    expect(JSON.parse(result.text)).toEqual(apiConfig)
    expect(result.warnings).toEqual([])
  })

  it('serializa TOML con claves, strings, números y booleanos', () => {
    const result = expectOk(formatDemoData(apiConfig, 'toml'))
    expect(result.text).toBe('host = "api.dev"\nport = 8443\nssl = true\n')
  })

  it('serializa TOML anidado y arreglos de objetos como [[tabla]]', () => {
    const data: DemoValue = {
      servidor: { host: 'api.dev', puerto: 8443 },
      endpoints: [
        { ruta: '/users', metodo: 'GET' },
        { ruta: '/posts', metodo: 'GET' }
      ]
    }
    const result = expectOk(formatDemoData(data, 'toml'))
    expect(result.text).toContain('[servidor]\nhost = "api.dev"\npuerto = 8443')
    expect(result.text).toContain('[[endpoints]]\nruta = "/users"\nmetodo = "GET"')
    expect(result.text).toContain('[[endpoints]]\nruta = "/posts"\nmetodo = "GET"')
  })

  it('omite null en TOML con aviso', () => {
    const result = expectOk(formatDemoData({ a: null, b: 1 }, 'toml'))
    expect(result.text).toBe('b = 1\n')
    expect(result.warnings.map((w) => w.code)).toEqual(['null_omitido'])
  })

  it('rechaza TOML con raíz no objeto y sugiere api_config', () => {
    const error = expectError(formatDemoData(endpoints, 'toml'))
    expect(error.code).toBe('formato_no_representable')
    expect(error.hintNode).toBe('api-config')
  })

  it('serializa XML con raíz saneada, atributos y texto', () => {
    const result = expectOk(formatDemoData(apiConfig, 'xml', { nodeName: 'api_config' }))
    expect(result.text).toBe(
      '<api_config>\n  <host>api.dev</host>\n  <port>8443</port>\n  <ssl>true</ssl>\n</api_config>\n'
    )
    expect(result.warnings.map((w) => w.code)).toContain('xml_tipos_como_texto')

    const attrs = expectOk(
      formatDemoData({ '@id': 7, etiqueta: ['a', 'b'] }, 'xml', { nodeName: 'producto' })
    )
    expect(attrs.text).toBe(
      '<producto id="7">\n  <etiqueta>a</etiqueta>\n  <etiqueta>b</etiqueta>\n</producto>\n'
    )

    const text = expectOk(formatDemoData({ '#text': 'hola' }, 'xml', { nodeName: 'saludo' }))
    expect(text.text).toBe('<saludo>hola</saludo>\n')
  })

  it('avisa cuando sanea nombres inválidos en XML', () => {
    const result = expectOk(formatDemoData({ 'bad key': 1 }, 'xml', { nodeName: 'api_config' }))
    expect(result.text).toContain('<bad_key>1</bad_key>')
    expect(result.warnings.map((w) => w.code)).toContain('xml_nombres_saneados')
  })

  it('serializa CSV a partir de una lista de objetos', () => {
    const result = expectOk(formatDemoData(endpoints, 'csv'))
    expect(result.text).toBe('ruta,metodo\n/users,GET\n/posts,GET\n')
    expect(result.warnings).toEqual([])
  })

  it('escapa celdas CSV y avisa de celdas JSON', () => {
    const data: DemoValue = [
      { nombre: 'Ana, "la jefa"', meta: { activa: true } },
      { nombre: 'Luis', meta: null }
    ]
    const result = expectOk(formatDemoData(data, 'csv'))
    expect(result.text).toBe('nombre,meta\n"Ana, ""la jefa""","{""activa"":true}"\nLuis,\n')
    expect(result.warnings.map((w) => w.code)).toEqual(['celda_json'])
  })

  it('rechaza CSV con raíz no tabular y sugiere endpoints', () => {
    const error = expectError(formatDemoData(apiConfig, 'csv'))
    expect(error.code).toBe('formato_no_representable')
    expect(error.hintNode).toBe('endpoints')
  })

  it('genera el módulo TS con data, tipo y export default', () => {
    const result = expectOk(formatDemoData(apiConfig, 'ts'))
    expect(result.text).toContain('export const data = {')
    expect(result.text).toContain('"host": "api.dev"')
    expect(result.text).toContain('} as const')
    expect(result.text).toContain('export type Nodo = typeof data')
    expect(result.text).toContain('export default data')
  })

  it('no muta los datos originales al serializar', () => {
    const original = JSON.parse(JSON.stringify(apiConfig))
    formatDemoData(apiConfig, 'json')
    formatDemoData(apiConfig, 'toml')
    formatDemoData(apiConfig, 'xml', { nodeName: 'api_config' })
    expect(apiConfig).toEqual(original)
  })

  it('createDemoData devuelve una copia profunda editable', () => {
    const copy = createDemoData('api-config') as { host: string }
    copy.host = 'otro.dev'
    expect((DEMO_NODES['api-config'].data as { host: string }).host).toBe('api.dev')
  })

  it('expone metadatos de formato completos', () => {
    expect(Object.keys(DEMO_FORMAT_META)).toEqual(['json', 'toml', 'xml', 'csv', 'ts'])
    expect(DEMO_FORMAT_META.json.mediaType).toBe('application/json')
    expect(DEMO_FORMAT_META.ts.extension).toBe('ts')
  })
})
