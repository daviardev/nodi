import { Component, type ErrorInfo, type ReactNode } from 'react'
import { es } from '@/i18n/app-es'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  hasError: boolean
}

const copy = es.app.errors

/** Barrera de error de la isla del workspace: evita una pantalla en blanco. */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Error no controlado en el workspace', error, info)
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <main id="app-contenido" className="app-error-boundary">
        <div className="ws-card app-error-card" role="alert">
          <h1>{copy.title}</h1>
          <p>{copy.text}</p>
          <div className="app-error-actions">
            <button
              type="button"
              className="ui-btn ui-btn--primary ui-btn--md"
              onClick={() => window.location.reload()}
            >
              {copy.reload}
            </button>
            <a className="ui-btn ui-btn--secondary ui-btn--md" href="/app">
              {copy.home}
            </a>
          </div>
        </div>
      </main>
    )
  }
}
