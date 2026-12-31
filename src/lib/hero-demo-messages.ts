/** Mensajes de la demo del hero; módulo mínimo para no cargar todo `es.ts` en la landing. */
export const HERO_DEMO_MESSAGES = {
  tomlRoot: 'TOML necesita un objeto en la raíz para exportarse.',
  csvRoot: 'CSV necesita una lista de objetos en la raíz para exportarse.',
  xmlTypes: 'XML guarda los valores como texto: al reimportar pueden cambiar de tipo.',
  xmlSanitized: 'Algunos nombres de etiqueta no eran válidos en XML y se han saneado.',
  tomlNull: 'Las claves con valor null se omiten en TOML.',
  csvJsonCell: 'Las celdas con objetos o listas se guardan como JSON.'
} as const
