/** Límite duro del modo invitado: 5 MB medidos en bytes UTF-8 del JSON. */
export const LOCAL_STORAGE_LIMIT_BYTES = 5 * 1024 * 1024

const encoder = new TextEncoder()

/** Bytes UTF-8 reales de un texto (no longitud de caracteres). */
export function utf8ByteLength(text: string): number {
  return encoder.encode(text).length
}

/** ¿El error del navegador es una cuota de almacenamiento excedida? */
export function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as { name?: unknown; code?: unknown }
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  )
}

/** Formato legible de bytes para el medidor de la UI (p. ej. `1,2 MB`). */
export function formatBytes(bytes: number, locale = 'es'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: value >= 10 ? 0 : 1
  })
  return `${formatter.format(value)} ${units[unitIndex]}`
}
