import type { ThemePreference } from '@/storage/settings'

export type ResolvedTheme = 'light' | 'dark'

/** Resuelve `system` con la preferencia del navegador; el resto es explícito. */
export function resolveThemePreference(preference: ThemePreference): ResolvedTheme {
  if (preference === 'system') {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }
  return preference === 'dark' ? 'dark' : 'light'
}

/** Aplica el tema al documento (`data-theme` + `color-scheme` + `theme-color`). */
export function applyResolvedTheme(theme: ResolvedTheme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.appTheme = theme
  root.style.colorScheme = theme
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'dark' ? '#0f1016' : '#5B4FE8'
}
