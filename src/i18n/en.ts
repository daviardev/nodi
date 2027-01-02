import { es } from './es'
import { enAppCopy, type Widen } from './en-app'

export type { Widen }

/**
 * Diccionario inglés completo (workspace + referencias de contenido). Solo se
 * usa en tests/tipos; el runtime carga `en-app.ts` bajo demanda.
 */
export const en: Widen<typeof es> = {
  ...enAppCopy,
  site: es.site as Widen<typeof es.site>,
  docsUi: es.docsUi as Widen<typeof es.docsUi>,
  meta: es.meta as Widen<typeof es.meta>,
  home: es.home as unknown as Widen<typeof es.home>,
  placeholder: es.placeholder as Widen<typeof es.placeholder>,
  pages: es.pages as unknown as Widen<typeof es.pages>,
  appPlaceholder: es.appPlaceholder as Widen<typeof es.appPlaceholder>
}
