/**
 * Nodi · Diccionario de UI en español (D-07).
 * Fuente única del copy visible: los componentes no deben hardcodear textos.
 */
export const es = {
  app: {
    name: 'Nodi'
  },
  meta: {
    home: {
      title: 'Inicio',
      description:
        'Edita estructuras sin código - Conecta nodos, organiza datos y exporta JSON, TOML, XML o CSV - Todo de forma visual'
    }
  },
  common: {
    formats: {
      json: 'JSON',
      toml: 'TOML',
      xml: 'XML',
      csv: 'CSV',
      ts: 'TS'
    }
  },
  home: {
    hero: {
      lockupLabel: 'Nodi',
      headline: {
        line1: 'Edita estructuras',
        accent: 'sin escribir',
        line2: 'código'
      },
      subtitle:
        'Conecta nodos, organiza datos y exporta a JSON, TOML, XML o CSV — todo de forma visual.',
      ctaPrimary: 'Crear nuevo nodo',
      ctaSecondary: 'Continúa con GitHub',
      hint: {
        commandKey: '⌘',
        newKey: 'N',
        newLabel: 'nuevo nodo',
        exportKey: 'E',
        exportLabel: 'exportar',
        separator: '·'
      },
      demo: {
        jsonOutputTitle: 'Salida JSON',
        validatedChip: 'Validado ✓',
        fieldsChip: '3 campos · 0 errores'
      }
    }
  }
} as const

export type Dictionary = typeof es
export type Locale = 'es'

export const defaultLocale: Locale = 'es'
