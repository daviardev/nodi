// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Badge } from './Badge'
import { Button } from './Button'
import { EmptyState } from './EmptyState'
import { IconButton } from './IconButton'
import { Input } from './Input'
import { Select } from './Select'
import { Tooltip } from './Tooltip'

afterEach(cleanup)

describe('Button', () => {
  it('renderiza variante, tamaño y tipo por defecto', () => {
    const onClick = vi.fn()
    render(
      <Button variant="secondary" size="sm" onClick={onClick}>
        Guardar
      </Button>
    )
    const button = screen.getByRole('button', { name: 'Guardar' })
    expect(button.getAttribute('type')).toBe('button')
    expect(button.className).toContain('ui-btn--secondary')
    expect(button.className).toContain('ui-btn--sm')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('muestra spinner y se desactiva mientras carga', () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Enviando
      </Button>
    )
    const button = screen.getByRole('button', { name: 'Enviando' })
    expect((button as HTMLButtonElement).disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.querySelector('.ui-spin')).not.toBeNull()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('acepta icono y clase extra', () => {
    render(
      <Button
        icon={
          <span data-testid="icono" aria-hidden="true">
            ＋
          </span>
        }
        className="extra"
      >
        Nuevo
      </Button>
    )
    expect(screen.getByTestId('icono')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Nuevo' }).className).toContain('extra')
  })
})

describe('IconButton', () => {
  it('expone etiqueta accesible y título', () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Cerrar panel" variant="danger" onClick={onClick}>
        <span aria-hidden="true">×</span>
      </IconButton>
    )
    const button = screen.getByRole('button', { name: 'Cerrar panel' })
    expect(button.getAttribute('title')).toBe('Cerrar panel')
    expect(button.className).toContain('ui-icon-btn--danger')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('Input y Select', () => {
  it('asocia label, hint y error con aria-describedby', () => {
    const { rerender } = render(<Input label="Nombre" hint="Visible en la lista" />)
    const input = screen.getByLabelText('Nombre') as HTMLInputElement
    const describedBy = input.getAttribute('aria-describedby') ?? ''
    expect(document.getElementById(describedBy)?.textContent).toBe('Visible en la lista')
    expect(input.getAttribute('aria-invalid')).toBeNull()

    rerender(<Input label="Nombre" hint="Visible en la lista" error="Obligatorio" />)
    const updated = screen.getByLabelText('Nombre')
    expect(updated.getAttribute('aria-invalid')).toBe('true')
    const ids = (updated.getAttribute('aria-describedby') ?? '').split(' ')
    expect(ids).toHaveLength(2)
    expect(screen.getByRole('alert').textContent).toBe('Obligatorio')
  })

  it('respeta id propio y escribe valores', () => {
    const onChange = vi.fn()
    render(<Input id="mi-campo" label="Campo" value="hola" onChange={onChange} />)
    const input = screen.getByLabelText('Campo')
    expect(input.id).toBe('mi-campo')
    expect((input as HTMLInputElement).value).toBe('hola')
  })

  it('renderiza opciones y estado de error en Select', () => {
    render(
      <Select
        label="Formato"
        error="Elige uno"
        defaultValue="json"
        options={[
          { value: 'json', label: 'JSON' },
          { value: 'csv', label: 'CSV' },
          { value: 'xml', label: 'XML', disabled: true }
        ]}
      />
    )
    const select = screen.getByLabelText('Formato') as HTMLSelectElement
    expect(select.value).toBe('json')
    expect(screen.getAllByRole('option')).toHaveLength(3)
    expect(select.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toBe('Elige uno')
    expect(Array.from(select.options).map((option) => option.value)).toEqual(['json', 'csv', 'xml'])
  })
})

describe('Badge, Tooltip y EmptyState', () => {
  it('pinta tono, punto y contenido', () => {
    render(
      <Badge tone="success" dot>
        Guardado
      </Badge>
    )
    const badge = screen.getByText('Guardado')
    expect(badge.className).toContain('ui-badge--success')
    expect(badge.querySelector('.ui-badge__dot')).not.toBeNull()
  })

  it('conecta el tooltip con su hijo mediante aria-describedby', () => {
    render(
      <Tooltip label="Exportar a JSON">
        <button type="button">Exportar</button>
      </Tooltip>
    )
    const button = screen.getByRole('button', { name: 'Exportar' })
    const tooltipId = button.getAttribute('aria-describedby')
    expect(tooltipId).toBeTruthy()
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip.id).toBe(tooltipId)
    expect(tooltip.textContent).toBe('Exportar a JSON')
  })

  it('renderiza estado vacío con icono, texto y acción', () => {
    render(
      <EmptyState
        icon={<span>◇</span>}
        title="Sin nodos"
        text="Crea tu primer nodo"
        action={<button type="button">Crear</button>}
      />
    )
    expect(screen.getByText('Sin nodos')).not.toBeNull()
    expect(screen.getByText('Crea tu primer nodo')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Crear' })).not.toBeNull()
  })
})
