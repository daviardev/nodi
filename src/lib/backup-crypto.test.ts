// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { decryptBackup, encryptBackup, isEncryptedBackup, PBKDF2_ITERATIONS } from './backup-crypto'

const PLAIN = JSON.stringify({ version: 1, nodes: [{ name: 'Pedidos', data: { ok: true } }] })

describe('backup cifrado con contraseña', () => {
  it('cifra y descifra ida y vuelta con AES-GCM', async () => {
    const encrypted = await encryptBackup(PLAIN, 'contraseña-segura')
    expect(encrypted.ok).toBe(true)
    if (!encrypted.ok) return
    expect(isEncryptedBackup(encrypted.value)).toBe(true)
    expect(encrypted.value).not.toContain('Pedidos')
    const parsed = JSON.parse(encrypted.value) as { iterations: number; salt: string; iv: string }
    expect(parsed.iterations).toBe(PBKDF2_ITERATIONS)
    expect(parsed.salt).not.toBe('')
    const decrypted = await decryptBackup(encrypted.value, 'contraseña-segura')
    expect(decrypted).toEqual({ ok: true, value: PLAIN })
  })

  it('rechaza contraseña incorrecta, contraseña corta y formato inválido', async () => {
    const encrypted = await encryptBackup(PLAIN, 'contraseña-segura')
    expect(encrypted.ok).toBe(true)
    if (!encrypted.ok) return
    expect(await decryptBackup(encrypted.value, 'otra-contraseña')).toEqual({
      ok: false,
      error: 'wrong_password'
    })
    expect((await encryptBackup(PLAIN, 'corta')).ok).toBe(false)
    expect(await decryptBackup('{ no json', 'contraseña-segura')).toEqual({
      ok: false,
      error: 'invalid_format'
    })
    expect(await decryptBackup(JSON.stringify({ format: 'otra' }), 'contraseña-segura')).toEqual({
      ok: false,
      error: 'invalid_format'
    })
    expect(isEncryptedBackup('no-json')).toBe(false)
    expect(isEncryptedBackup('{"format":"nodi-backup-encrypted"}')).toBe(true)
  })

  it('detecta manipulación del ciphertext', async () => {
    const encrypted = await encryptBackup(PLAIN, 'contraseña-segura')
    expect(encrypted.ok).toBe(true)
    if (!encrypted.ok) return
    const parsed = JSON.parse(encrypted.value) as { ciphertext: string }
    parsed.ciphertext = `${parsed.ciphertext.slice(0, -4)}AAAA`
    expect(await decryptBackup(JSON.stringify(parsed), 'contraseña-segura')).toEqual({
      ok: false,
      error: 'wrong_password'
    })
  })
})
