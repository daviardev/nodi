import { describe, expect, it } from 'vitest'
import { createBackupFilename, corruptBackupText, downloadTextFile } from './backup'

describe('helpers de backup', () => {
  it('genera nombres de archivo estables y sin caracteres problemáticos', () => {
    const name = createBackupFilename(new Date('2026-12-29T10:11:12.345Z'), 'corrupto')
    expect(name).toBe('nodi-corrupto-2026-12-29T10-11-12-345Z.json')
    expect(createBackupFilename(new Date('2026-12-29T10:11:12.345Z'))).toBe(
      'nodi-backup-2026-12-29T10-11-12-345Z.json'
    )
  })

  it('conserva el texto original de un backup corrupto', () => {
    expect(corruptBackupText('{ roto')).toBe('{ roto')
  })

  it('no intenta descargar fuera del navegador', () => {
    expect(downloadTextFile('backup.json', '{}')).toBe(false)
  })
})
