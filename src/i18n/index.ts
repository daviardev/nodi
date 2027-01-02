import type { AppLanguage } from '@/storage/settings'
import { es } from './app-es'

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
let englishPromise: Promise<UnknownRecord> | null = null
let requestId = 0

function loadEnglish(): Promise<UnknownRecord> {
  if (!englishPromise) {
    englishPromise = import('./en-app').then(
      (module) => module.enAppCopy as unknown as UnknownRecord
    )
  }
  return englishPromise
}

/**
 * Cambia el idioma de la UI del workspace mutando el diccionario `es` en su sitio.
 * El inglés se carga con `import()` dinámico solo la primera vez que se usa.
 */
export async function applyLanguage(language: AppLanguage): Promise<void> {
  if (language === currentLanguage) return
  const request = ++requestId
  if (language === 'en') {
    const english = await loadEnglish()
    if (request !== requestId) return
    mergeTokens(es as UnknownRecord, english)
  } else {
    mergeTokens(es as UnknownRecord, spanishOriginal)
  }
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
  requestId += 1
  mergeTokens(es as UnknownRecord, spanishOriginal)
  currentLanguage = 'es'
}
