import { useEffect, useRef, type RefObject } from 'react'

/**
 * Abre/cierra un `<dialog>` nativo con `showModal()` según `open`.
 * Mantiene el foco y el fondo inerte que ofrece el navegador.
 */
export function useModalDialog(open: boolean): RefObject<HTMLDialogElement | null> {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    try {
      if (open) {
        if (!dialog.open) dialog.showModal()
      } else if (dialog.open) {
        dialog.close()
      }
    } catch {
      // Navegadores/entornos sin showModal: el contenido sigue en el DOM.
      if (open) dialog.setAttribute('open', '')
      else dialog.removeAttribute('open')
    }
  }, [open])

  return ref
}
