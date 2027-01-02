import { describe, expect, it } from 'vitest'
import { buildDiagnostics } from './diagnostics'

describe('diagnóstico exportable', () => {
  it('incluye metadatos y contadores sin contenido de nodos', () => {
    const report = buildDiagnostics({
      version: '0.0.1',
      generatedAt: '2027-01-01T00:00:00.000Z',
      language: 'es',
      themePreference: 'system',
      resolvedTheme: 'dark',
      userAgent: 'TestBrowser/1.0',
      online: true,
      summary: {
        nodes: 2,
        templates: 1,
        versions: 3,
        requests: 4,
        environments: 1,
        apis: 1,
        endpoints: 5,
        usedBytes: 1024,
        limitBytes: 5242880
      },
      breakdown: {
        nodes: 1024,
        templates: 0,
        versions: 0,
        requests: 0,
        environments: 0,
        apis: 0,
        settings: 0
      },
      backup: { changesSinceBackup: 2, lastBackupAt: null }
    })
    expect(report).toMatchObject({
      app: 'Nodi',
      version: '0.0.1',
      encrypted: false,
      generatedAt: '2027-01-01T00:00:00.000Z',
      summary: { nodes: 2, endpoints: 5 }
    })
    expect(JSON.stringify(report)).not.toContain('data')
  })
})
