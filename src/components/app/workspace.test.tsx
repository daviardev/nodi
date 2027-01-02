// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ToastProvider } from '@/components/ui/Toast'
import { LOCAL_STORAGE_KEY } from '@/storage'
import { parseLocalState } from '@/storage/local'
import { resetWorkspaceStore, useWorkspaceStore } from '@/stores/workspace'
import { CreateNodeSheet } from './CreateNodeSheet'
import { WorkspaceDialogs } from './WorkspaceDialogs'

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

beforeEach(() => {
  localStorage.clear()
  resetWorkspaceStore()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  )
}

describe('CreateNodeSheet', () => {
  it('crea un nodo en blanco y lo guarda en nodi:v1', async () => {
    useWorkspaceStore.getState().openCreateSheet()
    renderWithProviders(<CreateNodeSheet />)

    const input = screen.getByLabelText('Nombre del nodo')
    fireEvent.change(input, { target: { value: 'mi_nodo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear nodo' }))

    await waitFor(() => {
      expect(useWorkspaceStore.getState().createSheetOpen).toBe(false)
    })
    const stored = parseLocalState(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(stored.ok).toBe(true)
    if (!stored.ok) return
    expect(stored.state.nodes).toHaveLength(1)
    expect(stored.state.nodes[0]?.name).toBe('mi_nodo')
    expect(stored.state.nodes[0]?.format).toBe('json')
    expect(stored.state.nodes[0]?.data).toEqual({})
  })

  it('muestra error si el nombre está vacío y no crea nada', async () => {
    useWorkspaceStore.getState().openCreateSheet()
    renderWithProviders(<CreateNodeSheet />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear nodo' }))
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Escribe un nombre para el nodo.'
    )
    expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBeNull()
    expect(useWorkspaceStore.getState().createSheetOpen).toBe(true)
  })

  it('crea desde plantilla con el formato y nombre de la plantilla', async () => {
    useWorkspaceStore.getState().openCreateSheet('pedidos')
    renderWithProviders(<CreateNodeSheet />)

    expect((screen.getByLabelText('Nombre del nodo') as HTMLInputElement).value).toBe('Pedidos')
    expect((screen.getByLabelText('Plantilla') as HTMLSelectElement).value).toBe('pedidos')
    fireEvent.click(screen.getByRole('button', { name: 'Crear nodo' }))

    await waitFor(() => {
      expect(useWorkspaceStore.getState().createSheetOpen).toBe(false)
    })
    const stored = parseLocalState(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(stored.ok).toBe(true)
    if (!stored.ok) return
    const node = stored.state.nodes[0]
    expect(node?.name).toBe('Pedidos')
    expect(node?.format).toBe('json')
    expect(Array.isArray(node?.data)).toBe(true)
    if (Array.isArray(node?.data)) expect(node.data).toHaveLength(3)
  })

  it('permite cambiar a modo en blanco con formato CSV', async () => {
    useWorkspaceStore.getState().openCreateSheet('api_config')
    renderWithProviders(<CreateNodeSheet />)

    fireEvent.click(screen.getByRole('tab', { name: 'En blanco' }))
    fireEvent.change(screen.getByLabelText('Formato'), { target: { value: 'csv' } })
    fireEvent.change(screen.getByLabelText('Nombre del nodo'), { target: { value: 'lista' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear nodo' }))

    await waitFor(() => {
      expect(useWorkspaceStore.getState().createSheetOpen).toBe(false)
    })
    const stored = parseLocalState(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(stored.ok).toBe(true)
    if (stored.ok) {
      expect(stored.state.nodes[0]?.format).toBe('csv')
      expect(stored.state.nodes[0]?.data).toEqual([])
    }
  })
})

describe('WorkspaceDialogs', () => {
  it('muestra el diálogo de cuota con uso, exporta backup y abre el aviso de auth', async () => {
    const adapter = useWorkspaceStore
    await adapter.getState().init()
    await adapter.getState().createNode({ name: 'Respaldo', format: 'json' })
    useWorkspaceStore.setState({ quota: { usedBytes: 1024, limitBytes: 5242880 } })

    const createObjectURL = vi.fn(() => 'blob:backup')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    renderWithProviders(<WorkspaceDialogs />)

    const dialogs = () => Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]'))
    expect(dialogs()).toHaveLength(1)
    expect(screen.getByText('Almacenamiento lleno')).not.toBeNull()
    expect(screen.getByText('1 KB / 5 MB')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Exportar backup' }))
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText('Backup descargado')).not.toBeNull())

    fireEvent.click(screen.getByRole('button', { name: 'Conectar GitHub' }))
    await waitFor(() => expect(dialogs().length).toBe(2))
    expect(screen.getByText('Conectado no disponible en esta instancia')).not.toBeNull()

    const authDialog = dialogs().find(
      (dialog) =>
        dialog.querySelector('.ui-dialog__title')?.textContent ===
        'Conectado no disponible en esta instancia'
    )
    expect(authDialog).toBeDefined()
    if (authDialog) fireEvent.click(within(authDialog).getByRole('button', { name: 'Entendido' }))

    const quotaDialog = dialogs().find(
      (dialog) => dialog.querySelector('.ui-dialog__title')?.textContent === 'Almacenamiento lleno'
    )
    expect(quotaDialog).toBeDefined()
    if (quotaDialog) {
      fireEvent.click(within(quotaDialog).getByRole('button', { name: 'Entendido' }))
    }
    expect(useWorkspaceStore.getState().quota).toBeNull()
  })

  it('guarda un nodo como plantilla, crea nodos desde ella y la elimina', async () => {
    await useWorkspaceStore.getState().init()
    const created = await useWorkspaceStore
      .getState()
      .createNode({ name: 'Receta', format: 'json', data: { pasos: ['mezclar'] } })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    const saved = await useWorkspaceStore.getState().saveNodeAsTemplate(created.value.id, {
      name: 'Receta base',
      description: 'Recetas dulces'
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.value.category).toBe('personal')
    expect(saved.value.data).toEqual({ pasos: ['mezclar'] })
    expect(useWorkspaceStore.getState().customTemplates).toHaveLength(1)

    const copy = await useWorkspaceStore.getState().createFromTemplate(saved.value.id, 'Tarta')
    expect(copy.ok).toBe(true)
    if (!copy.ok) return
    expect(copy.value.name).toBe('Tarta')
    expect(copy.value.format).toBe('json')
    expect(copy.value.data).toEqual({ pasos: ['mezclar'] })
    expect(copy.value.id).not.toBe(created.value.id)

    const stored = parseLocalState(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(stored.ok && stored.state.templates).toHaveLength(1)

    const updated = await useWorkspaceStore
      .getState()
      .updateCustomTemplate(saved.value.id, { name: 'Receta mejorada', description: 'Nueva' })
    expect(updated.ok).toBe(true)
    if (updated.ok) expect(updated.value.name).toBe('Receta mejorada')

    const duplicated = await useWorkspaceStore.getState().duplicateCustomTemplate(saved.value.id)
    expect(duplicated.ok).toBe(true)
    if (duplicated.ok) {
      expect(duplicated.value.name).toBe('Receta mejorada (copia)')
      expect(duplicated.value.id).not.toBe(saved.value.id)
      expect(useWorkspaceStore.getState().customTemplates).toHaveLength(2)
    }

    const missing = await useWorkspaceStore
      .getState()
      .saveNodeAsTemplate('no-existe', { name: 'Nada' })
    expect(missing).toEqual({ ok: false, code: 'node_not_found' })

    const deleted = await useWorkspaceStore.getState().deleteCustomTemplate(saved.value.id)
    expect(deleted.ok).toBe(true)
    if (duplicated.ok) {
      await useWorkspaceStore.getState().deleteCustomTemplate(duplicated.value.id)
    }
    expect(deleted.ok).toBe(true)
    expect(useWorkspaceStore.getState().customTemplates).toEqual([])
  })

  it('confirma y ejecuta el borrado de un nodo', async () => {
    await useWorkspaceStore.getState().init()
    const created = await useWorkspaceStore
      .getState()
      .createNode({ name: 'Borrar', format: 'json' })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    useWorkspaceStore.getState().requestDelete({
      id: created.value.id,
      name: created.value.name,
      format: created.value.format,
      createdAt: created.value.createdAt,
      updatedAt: created.value.updatedAt
    })

    renderWithProviders(<WorkspaceDialogs />)
    expect(screen.getByText('¿Eliminar este nodo?')).not.toBeNull()
    expect(screen.getByText(/«Borrar»/)).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => {
      expect(useWorkspaceStore.getState().nodes).toEqual([])
    })
    expect(useWorkspaceStore.getState().deleteTarget).toBeNull()
    const stored = parseLocalState(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '')
    expect(stored.ok && stored.state.nodes).toEqual([])
  })
})
