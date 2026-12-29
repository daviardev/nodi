/** Formatos legibles de fechas para la UI (locale español, sin dependencias). */
export function formatDateTime(iso: string, locale = 'es'): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}
