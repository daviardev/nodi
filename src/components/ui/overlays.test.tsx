// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ConfirmDialog } from './ConfirmDialog'
import { Dialog } from './Dialog'
import { Sheet } from './Sheet'

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open')
    }
  }
})

afterEach(cleanup)

describe('Dialog', () => {
  it('abre el dialog nativo y cierra con el botón', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <Dialog open onClose={onClose} title="Título" description="Descripción">
        <p>Contenido</p>
      </Dialog>
    )
    const dialog = document.querySelector('dialog') as HTMLDialogElement
    expect(dialog.open).toBe(true)
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy()
    expect(screen.getByText('Título')).not.toBeNull()
    expect(screen.getByText('Descripción')).not.toBeNull()
    expect(screen.getByText('Contenido')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(
      <Dialog open={false} onClose={onClose} title="Título">
        <p>Contenido</p>
      </Dialog>
    )
    expect(dialog.open).toBe(false)
  })

  it('cierra con Escape (cancel) y con clic en el backdrop', () => {
    const onClose = vi.fn()
    render(
      <Dialog open onClose={onClose} title="Aviso">
        <p>Cuerpo</p>
      </Dialog>
    )
    const dialog = document.querySelector('dialog') as HTMLDialogElement
    const cancelEvent = new Event('cancel', { bubbles: true, cancelable: true })
    dialog.dispatchEvent(cancelEvent)
    expect(cancelEvent.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.mouseDown(dialog)
    expect(onClose).toHaveBeenCalledTimes(2)

    fireEvent.mouseDown(screen.getByText('Cuerpo'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('puede ocultar el botón de cierre', () => {
    render(
      <Dialog open onClose={() => undefined} title="Sin cierre" hideClose>
        <p>Contenido</p>
      </Dialog>
    )
    expect(screen.queryByRole('button', { name: 'Cerrar' })).toBeNull()
  })
})

describe('Sheet', () => {
  it('abre como drawer lateral, muestra cabecera y pie, y cierra', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <Sheet
        open
        onClose={onClose}
        title="Nuevo nodo"
        description="Elige nombre y formato"
        footer={<button type="button">Crear</button>}
      >
        <p>Formulario</p>
      </Sheet>
    )
    const sheet = document.querySelector('dialog.ui-sheet') as HTMLDialogElement
    expect(sheet.open).toBe(true)
    expect(screen.getByText('Nuevo nodo')).not.toBeNull()
    expect(screen.getByText('Formulario')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Crear' })).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(
      <Sheet open={false} onClose={onClose} title="Nuevo nodo">
        <p>Formulario</p>
      </Sheet>
    )
    expect(sheet.open).toBe(false)
  })
})

describe('ConfirmDialog', () => {
  it('confirma y cancela con etiquetas propias', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open
        title="¿Eliminar nodo?"
        text="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Esta acción no se puede deshacer.')).not.toBeNull()
  })

  it('bloquea los botones mientras está cargando', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open
        loading
        title="Eliminando"
        text="Un momento"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    expect((screen.getByRole('button', { name: 'Eliminar' }) as HTMLButtonElement).disabled).toBe(
      true
    )
    expect((screen.getByRole('button', { name: 'Cancelar' }) as HTMLButtonElement).disabled).toBe(
      true
    )
    expect(screen.queryByRole('button', { name: 'Cerrar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).not.toHaveBeenCalled()
  })
})
