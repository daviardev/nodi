import { describe, expect, it } from 'vitest'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'
import {
  FORMAT_CODECS,
  SERIALIZE_CODECS_ORDER,
  detectFormatFromFilename,
  extensionForFormat,
  getCodec,
  parseFormat,
  serializeFormat
} from './index'

describe('registro de codecs', () => {
  it('registra los 5 formatos con extensión y media type', () => {
    expect(Object.keys(FORMAT_CODECS).sort()).toEqual([...FORMAT_IDS].sort())
    expect(SERIALIZE_CODECS_ORDER).toEqual(['json', 'toml', 'xml', 'csv', 'ts'])
    for (const format of FORMAT_IDS) {
      const codec = getCodec(format)
      expect(codec.id).toBe(format)
      expect(codec.label.length).toBeGreaterThan(0)
      expect(codec.extension.length).toBeGreaterThan(0)
      expect(codec.mediaType.length).toBeGreaterThan(0)
      expect(extensionForFormat(format)).toBe(codec.extension)
    }
  })

  it('detecta el formato por extensión del archivo', () => {
    expect(detectFormatFromFilename('api_config.json')).toBe('json')
    expect(detectFormatFromFilename('datos.TOML')).toBe('toml')
    expect(detectFormatFromFilename('producto.xml')).toBe('xml')
    expect(detectFormatFromFilename('usuarios.csv')).toBe('csv')
    expect(detectFormatFromFilename('pedidos.ts')).toBe('ts')
    expect(detectFormatFromFilename('README.md')).toBeNull()
    expect(detectFormatFromFilename('sin-extension')).toBeNull()
    expect(detectFormatFromFilename('archivo.')).toBeNull()
  })

  it('serializa y parsea con los helpers de formato', () => {
    const data = { host: 'api.dev', port: 8443, ssl: true }
    expect(parseFormat('json', serializeFormat('json', data).ok ? '{"a":1}' : '')).toEqual({
      ok: true,
      data: { a: 1 },
      warnings: []
    })
    expect(serializeFormat('toml', data).ok).toBe(true)
    expect(parseFormat('toml', 'host = "api.dev"').ok).toBe(true)
  })

  it('ningún codec lanza excepciones no capturadas con entradas raras', () => {
    const weirdRoots: Array<{ input: unknown; format: FormatId }> = [
      { format: 'json', input: undefined },
      { format: 'toml', input: null },
      { format: 'toml', input: { a: () => 1 } },
      { format: 'csv', input: { a: 1 } },
      { format: 'xml', input: { a: Number.NaN } },
      { format: 'ts', input: { a: Number.POSITIVE_INFINITY } },
      { format: 'ts', input: undefined }
    ]
    for (const { format, input } of weirdRoots) {
      expect(() => FORMAT_CODECS[format].serialize(input as never)).not.toThrow()
      const result = FORMAT_CODECS[format].serialize(input as never)
      expect(result.ok).toBe(false)
    }

    for (const format of FORMAT_IDS) {
      for (const text of ['', '\u0000', '{{{', '<<<', 'a =', '"', 'export', '[]', '{}']) {
        expect(() => FORMAT_CODECS[format].parse(text)).not.toThrow()
        const result = FORMAT_CODECS[format].parse(text)
        expect(typeof result.ok).toBe('boolean')
      }
    }
  })
})
