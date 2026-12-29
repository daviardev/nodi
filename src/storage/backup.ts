/** Utilidades de backup descargable (solo navegador cuando se dispara la descarga). */

export function createBackupFilename(date: Date = new Date(), suffix = 'backup'): string {
  const stamp = date.toISOString().replace(/[:.]/g, '-')
  return `nodi-${suffix}-${stamp}.json`
}

/** Texto de backup a partir de un estado corrupto tal cual estaba en `localStorage`. */
export function corruptBackupText(raw: string): string {
  return raw
}

/** Dispara la descarga de un archivo de texto (no-op fuera del navegador). */
export function downloadTextFile(
  filename: string,
  text: string,
  mimeType = 'application/json'
): boolean {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false
  }
  const blob = new Blob([text], { type: `${mimeType};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
