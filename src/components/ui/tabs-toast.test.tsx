// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Tabs } from './Tabs'
import { ToastProvider, useToast } from './Toast'

afterEach(cleanup)

describe('Tabs', () => {
  const items = [
    { id: 'arbol', label: 'Árbol' },
    { id: 'tabla', label: 'Tabla' },
    { id: 'codigo', label: 'Código', disabled: true },
    { id: 'json', label: 'JSON' }
  ]

  it('marca la pestaña activa y permite clic', () => {
    const onChange = vi.fn()
    render(<Tabs label="Vista" items={items} value="arbol" onChange={onChange} />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(4)
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true')
    expect(tabs[0]?.tabIndex).toBe(0)
    expect(tabs[1]?.getAttribute('aria-selected')).toBe('false')
    expect(tabs[1]?.tabIndex).toBe(-1)
    expect((tabs[2] as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(tabs[1] as HTMLElement)
    expect(onChange).toHaveBeenCalledWith('tabla')
  })

  it('navega con flechas, Home y End saltando pestañas deshabilitadas', () => {
    const onChange = vi.fn()
    render(<Tabs label="Vista" items={items} value="arbol" onChange={onChange} />)
    const tabs = screen.getAllByRole('tab')
    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('tabla')
    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('json')
    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith('json')
    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'Home' })
    expect(onChange).toHaveBeenLastCalledWith('arbol')
    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'x' })
    expect(onChange).toHaveBeenCalledTimes(4)
  })
})

function ToastTrigger() {
  const { toast } = useToast()
  return (
    <button type="button" onClick={() => toast('Nodo guardado', { tone: 'success' })}>
      Lanzar
    </button>
  )
}

describe('Isla dinámica de avisos (ToastProvider)', () => {
  it('permanece oculta sin avisos y aparece con animación al lanzar uno', async () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Lanzar' }))
    const toast = screen.getByRole('status')
    expect(toast.textContent).toContain('Nodo guardado')
    expect(toast.className).toContain('ui-island')
    expect(toast.className).toContain('ui-toast--success')
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => {
      expect(screen.queryByText('Nodo guardado')).toBeNull()
    })
  })

  it('se expande al pasar el cursor mostrando el motivo y se colapsa al salir', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Lanzar' }))
    const toast = screen.getByRole('status')
    expect(toast.className).not.toContain('is-expanded')
    fireEvent.mouseEnter(toast)
    expect(toast.className).toContain('is-expanded')
    expect(toast.textContent).toContain('La acción se completó correctamente.')
    fireEvent.mouseLeave(toast)
    expect(toast.className).not.toContain('is-expanded')
  })

  it('reemplaza el aviso activo por el más reciente', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Lanzar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lanzar' }))
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.getByText('Nodo guardado')).toBeTruthy()
  })

  it('falla de forma explícita fuera del provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    function Bad() {
      useToast()
      return null
    }
    expect(() => render(<Bad />)).toThrow('ToastProvider')
    spy.mockRestore()
  })
})
