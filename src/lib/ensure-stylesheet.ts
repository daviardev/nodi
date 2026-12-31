const loaded = new Set<string>()

/**
 * Inyecta una hoja de estilos bajo demanda (rutas perezosas y Monaco) para no
 * incluir CSS de toda la app en el HTML inicial de `/app`.
 */
export function ensureStylesheet(href: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve()
  if (loaded.has(href)) return Promise.resolve()
  const absolute = new URL(href, window.location.href).toString()
  if (loaded.has(absolute)) return Promise.resolve()
  loaded.add(absolute)
  const existing = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
  if (existing.some((link) => link.href === absolute)) return Promise.resolve()
  return new Promise((resolve) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.nodiStyle = 'route'
    const done = () => resolve()
    link.addEventListener('load', done, { once: true })
    link.addEventListener('error', done, { once: true })
    document.head.appendChild(link)
  })
}
