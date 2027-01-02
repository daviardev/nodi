// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { resetWorkspaceStore } from '@/stores/workspace'
import App from './App'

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
  window.history.replaceState({}, '', '/app')
})

afterEach(() => {
  cleanup()
})

describe('App en modo invitado sin variables de Supabase', () => {
  it('arranca en /app, muestra Inicio y el aviso honesto de auth', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Tus nodos' })).toBeTruthy()
    expect(screen.getAllByText('Modo invitado').length).toBeGreaterThan(0)
    expect(await screen.findByText('Aún no hay nodos')).toBeTruthy()

    const connectButtons = screen.getAllByRole('button', { name: 'Conectar GitHub' })
    fireEvent.click(connectButtons[0] as HTMLElement)
    expect(await screen.findByText('Conectado no disponible en esta instancia')).toBeTruthy()
  })

  it('abre la hoja de creación al entrar en /app?nuevo=1 y limpia la URL', async () => {
    window.history.replaceState({}, '', '/app?nuevo=1')
    render(<App />)

    await waitFor(() => {
      expect(document.querySelector('.ui-sheet')?.hasAttribute('open')).toBe(true)
    })
    await waitFor(() => {
      expect(window.location.search).toBe('')
    })
    expect(screen.getByRole('heading', { name: 'Crear nuevo nodo' })).toBeTruthy()
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('create-node-name')
    })
  })
})
