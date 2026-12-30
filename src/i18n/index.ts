import type { AppLanguage } from '@/storage/settings'
import { en } from './en'
import { es } from './es'

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Copia `source` sobre `target` conservando las referencias de los objetos anidados. */
function mergeTokens(target: UnknownRecord, source: UnknownRecord): void {
  for (const key of Object.keys(source)) {
    const next = source[key]
    const current = target[key]
    if (isRecord(next) && isRecord(current)) {
      mergeTokens(current, next)
    } else {
      target[key] = next
    }
  }
}

const spanishOriginal = deepClone(es) as UnknownRecord
let currentLanguage: AppLanguage = 'es'

/**
 * Cambia el idioma de la UI del workspace mutando el diccionario `es` en su sitio.
 * Los componentes que guardan referencias a subobjetos (`es.app.editor…`) leen los
 * textos actualizados en el siguiente render.
 */
export function applyLanguage(language: AppLanguage): void {
  if (language === currentLanguage) return
  const source = language === 'en' ? (en as unknown as UnknownRecord) : spanishOriginal
  mergeTokens(es as unknown as UnknownRecord, source)
  currentLanguage = language
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
  }
}

export function getLanguage(): AppLanguage {
  return currentLanguage
}

/** Solo para tests: vuelve al español y reinicia el idioma activo. */
export function resetLanguageForTests(): void {
  mergeTokens(es as unknown as UnknownRecord, spanishOriginal)
  currentLanguage = 'es'
}
