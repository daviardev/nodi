import { LocalStorageAdapter } from './local'

/**
 * Instancia única de `LocalStorageAdapter` compartida por el store del
 * workspace y el del editor. Si cada store tuviera su propio adaptador,
 * sus cachés en memoria podrían pisarse al guardar.
 */
let instance: LocalStorageAdapter | null = null

export function getLocalAdapter(): LocalStorageAdapter {
  if (!instance) instance = new LocalStorageAdapter()
  return instance
}

/** Reinicia la instancia (tests). */
export function resetLocalAdapter(): void {
  instance = null
}
