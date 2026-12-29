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
        fieldsChip: '3 campos · 0 errores',
        caption: 'Demo interactiva: toca un nodo para probarlo',
        openLabel: 'Abrir demo interactiva de',
        mobileTitle: 'Preludio interactivo',
        mobileText: 'Edita api_config y míralo como JSON, TOML, XML, CSV, TS o respuesta de API.',
        mobileHint: 'Sin cuenta · no se guarda nada',
        closeLabel: 'Cerrar demo',
        viewLabel: 'Vista',
        fieldsTitle: 'Campos',
        fieldsHint: 'Edita y mira el resultado',
        modes: {
          file: 'Archivo',
          api: 'API'
        },
        formatLabel: 'Formato',
        copy: 'Copiar',
        copied: 'Copiado ✓',
        copyError: 'No se pudo copiar',
        send: 'Enviar',
        sending: 'Enviando…',
        resend: 'Enviar de nuevo',
        apiHint: 'Pulsa Enviar para simular la petición',
        statusOk: '200 OK',
        tryWith: 'Probar con',
        messages: {
          tomlRoot: 'TOML necesita un objeto en la raíz para exportarse.',
          csvRoot: 'CSV necesita una lista de objetos en la raíz para exportarse.',
          xmlTypes: 'XML guarda los valores como texto: al reimportar pueden cambiar de tipo.',
          xmlSanitized: 'Algunos nombres de etiqueta no eran válidos en XML y se han saneado.',
          tomlNull: 'Las claves con valor null se omiten en TOML.',
          csvJsonCell: 'Las celdas con objetos o listas se guardan como JSON.'
        }
      }
    }
  }
} as const

export type Dictionary = typeof es
export type Locale = 'es'

export const defaultLocale: Locale = 'es'
