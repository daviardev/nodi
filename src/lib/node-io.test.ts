import { describe, expect, it } from 'vitest'
import { getTemplateById } from '@/domain/node/templates'
import {
  MAX_IMPORT_FILE_BYTES,
  buildExportFile,
  parseImportedFile,
  sanitizeFilename,
  suggestNodeNameFromFilename
} from './node-io'

describe('sanitizeFilename y nombre sugerido', () => {
  it('sanea caracteres inválidos y limita longitud', () => {
    expect(sanitizeFilename('api_config')).toBe('api_config')
    expect(sanitizeFilename('  mi nodo  ')).toBe('mi nodo')
    expect(sanitizeFilename('a/b\\c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j')
    expect(sanitizeFilename('...oculto...')).toBe('oculto')
    expect(sanitizeFilename('   ')).toBe('nodo')
    expect(sanitizeFilename('x'.repeat(120)).length).toBe(80)
  })

  it('sugiere nombre sin extensión ni ruta', () => {
    expect(suggestNodeNameFromFilename('api_config.json')).toBe('api_config')
    expect(suggestNodeNameFromFilename('carpeta/producto.xml')).toBe('producto')
    expect(suggestNodeNameFromFilename('C:\\datos\\usuarios.CSV')).toBe('usuarios')
    expect(suggestNodeNameFromFilename('.env')).toBe('.env')
    expect(suggestNodeNameFromFilename('sin_extension')).toBe('sin_extension')
    expect(suggestNodeNameFromFilename('   .json')).toBe('nodo_importado')
    expect(suggestNodeNameFromFilename(`${'a'.repeat(140)}.json`).length).toBe(120)
  })
})

describe('buildExportFile', () => {
  it('exporta todas las plantillas en su formato con nombre y media type', () => {
    for (const template of [
      getTemplateById('api_config'),
      getTemplateById('usuarios'),
      getTemplateById('producto'),
      getTemplateById('settings'),
      getTemplateById('tipos_pedido'),
      getTemplateById('pedidos')
    ]) {
      expect(template).toBeDefined()
      if (!template) continue
      const result = buildExportFile(template)
      expect(result.ok, template.id).toBe(true)
      if (!result.ok) continue
      expect(result.value.filename).toBe(`${sanitizeFilename(template.name)}.${template.format}`)
      expect(result.value.text.length).toBeGreaterThan(0)
      expect(result.value.mediaType.length).toBeGreaterThan(0)
      if (template.id === 'producto') {
        expect(result.value.warnings[0]?.code).toBe('xml_nombres_saneados')
      } else {
        expect(result.value.warnings).toEqual([])
      }
    }
  })

  it('sanea el nombre del archivo y devuelve avisos de pérdida', () => {
    const result = buildExportFile({
      name: 'mi/nodo',
      format: 'toml',
      data: { a: 1, b: null }
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.filename).toBe('mi_nodo.toml')
    expect(result.value.warnings[0]?.code).toBe('null_omitido')
  })

  it('devuelve error tipado cuando el formato no representa los datos', () => {
    const result = buildExportFile({ name: 'x', format: 'csv', data: { a: 1 } })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('formato_no_representable')
  })
})

describe('parseImportedFile', () => {
  it('importa archivos exportados en los 5 formatos', () => {
    const formats = ['json', 'toml', 'xml', 'csv', 'ts'] as const
    const sources = {
      json: getTemplateById('api_config'),
      toml: getTemplateById('settings'),
      xml: getTemplateById('producto'),
      csv: getTemplateById('usuarios'),
      ts: getTemplateById('tipos_pedido')
    }
    for (const format of formats) {
      const source = sources[format]
      expect(source).toBeDefined()
      if (!source) continue
      const exported = buildExportFile(source)
      expect(exported.ok).toBe(true)
      if (!exported.ok) continue
      const imported = parseImportedFile(exported.value.filename, exported.value.text)
      expect(imported.ok, format).toBe(true)
      if (!imported.ok) continue
      expect(imported.value.name).toBe(source.name)
      expect(imported.value.format).toBe(format)
      if (format === 'xml') {
        expect(imported.value.warnings[0]?.code).toBe('xml_tipos_como_texto')
      } else {
        expect(imported.value.data).toEqual(source.data)
      }
    }
  })

  it('rechaza extensiones no soportadas, archivos vacíos y demasiado grandes', () => {
    const unsupported = parseImportedFile('datos.yaml', 'a: 1')
    expect(unsupported.ok).toBe(false)
    if (!unsupported.ok) expect(unsupported.error.code).toBe('formato_no_soportado')

    const empty = parseImportedFile('vacio.json', '   ')
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.error.code).toBe('archivo_vacio')

    const big = parseImportedFile('grande.json', '{}', { maxBytes: 1 })
    expect(big.ok).toBe(false)
    if (!big.ok) expect(big.error.code).toBe('archivo_demasiado_grande')
    expect(MAX_IMPORT_FILE_BYTES).toBe(5 * 1024 * 1024)
  })

  it('propaga errores de parseo del codec', () => {
    const invalidJson = parseImportedFile('roto.json', '{ roto')
    expect(invalidJson.ok).toBe(false)
    if (!invalidJson.ok) expect(invalidJson.error.code).toBe('json_invalido')

    const invalidTs = parseImportedFile('roto.ts', 'export const data = 1 + 2')
    expect(invalidTs.ok).toBe(false)
    if (!invalidTs.ok) expect(invalidTs.error.code).toBe('ts_invalido')
  })
})
