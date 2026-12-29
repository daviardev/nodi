/**
 * Aplica la preferencia de reducción de movimiento del workspace.
 * La preferencia del sistema (`prefers-reduced-motion`) se sigue respetando por CSS.
 */
export function applyMotionPreference(reduceMotion: boolean): void {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('reduce-motion', reduceMotion)
}
