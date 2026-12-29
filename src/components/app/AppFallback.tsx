import { useState } from 'react'
import App from './App'

/**
 * Fallback de rutas dinámicas de `/app/*` para el 404 estático (p. ej.
 * `/app/nodos/:id` al recargar) mientras el proyecto siga en output static.
 * En F4, con output server, la ruta se resolverá directamente en el servidor.
 */
export function AppFallback() {
  const [isAppRoute] = useState(
    () => typeof window !== 'undefined' && window.location.pathname.startsWith('/app')
  )
  if (!isAppRoute) return null
  return <App />
}
