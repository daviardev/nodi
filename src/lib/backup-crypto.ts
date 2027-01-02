/**
 * Cifrado local de backups con contraseña usando WebCrypto (PBKDF2 + AES-GCM).
 * El archivo resultante es un JSON autodescriptivo que solo puede restaurarse
 * con la misma contraseña; no se guarda ninguna clave.
 */

export const ENCRYPTED_BACKUP_FORMAT = 'nodi-backup-encrypted'
export const ENCRYPTED_BACKUP_VERSION = 1
export const PBKDF2_ITERATIONS = 150_000

export interface EncryptedBackupPayload {
  format: typeof ENCRYPTED_BACKUP_FORMAT
  version: typeof ENCRYPTED_BACKUP_VERSION
  algorithm: 'AES-GCM'
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  iv: string
  ciphertext: string
}

export type BackupCryptoResult<T> =
  | { ok: true; value: T }
  | {
      ok: false
      error: 'crypto_unavailable' | 'invalid_password' | 'invalid_format' | 'wrong_password'
    }

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function cryptoApi(): Crypto | null {
  if (typeof globalThis.crypto === 'undefined') return null
  if (!globalThis.crypto.subtle) return null
  return globalThis.crypto
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array | null {
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

async function deriveKey(
  crypto: Crypto,
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey'
  ])
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptBackup(
  plainText: string,
  password: string
): Promise<BackupCryptoResult<string>> {
  const crypto = cryptoApi()
  if (!crypto) return { ok: false, error: 'crypto_unavailable' }
  if (password.length < 8) return { ok: false, error: 'invalid_password' }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(crypto, password, salt, PBKDF2_ITERATIONS)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoder.encode(plainText)
  )
  const payload: EncryptedBackupPayload = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: ENCRYPTED_BACKUP_VERSION,
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted))
  }
  return { ok: true, value: JSON.stringify(payload, null, 2) }
}

export function isEncryptedBackup(text: string): boolean {
  try {
    const parsed = JSON.parse(text) as { format?: unknown }
    return parsed.format === ENCRYPTED_BACKUP_FORMAT
  } catch {
    return false
  }
}

export async function decryptBackup(
  text: string,
  password: string
): Promise<BackupCryptoResult<string>> {
  const crypto = cryptoApi()
  if (!crypto) return { ok: false, error: 'crypto_unavailable' }
  let parsed: Partial<EncryptedBackupPayload>
  try {
    parsed = JSON.parse(text) as Partial<EncryptedBackupPayload>
  } catch {
    return { ok: false, error: 'invalid_format' }
  }
  if (
    parsed.format !== ENCRYPTED_BACKUP_FORMAT ||
    parsed.version !== ENCRYPTED_BACKUP_VERSION ||
    parsed.algorithm !== 'AES-GCM' ||
    parsed.kdf !== 'PBKDF2-SHA256' ||
    typeof parsed.iterations !== 'number' ||
    parsed.iterations < 10_000 ||
    parsed.iterations > 5_000_000 ||
    typeof parsed.salt !== 'string' ||
    typeof parsed.iv !== 'string' ||
    typeof parsed.ciphertext !== 'string'
  ) {
    return { ok: false, error: 'invalid_format' }
  }
  const salt = fromBase64(parsed.salt)
  const iv = fromBase64(parsed.iv)
  const ciphertext = fromBase64(parsed.ciphertext)
  if (!salt || !iv || !ciphertext) return { ok: false, error: 'invalid_format' }
  try {
    const key = await deriveKey(crypto, password, salt, parsed.iterations)
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    )
    return { ok: true, value: decoder.decode(decrypted) }
  } catch {
    return { ok: false, error: 'wrong_password' }
  }
}
