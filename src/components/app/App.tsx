import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { ToastProvider } from '@/components/ui/Toast'
import { AppShell } from './AppShell'
import { AppErrorBoundary } from './AppErrorBoundary'
import { PlaygroundScreen } from '@/components/playground/PlaygroundScreen'
import { ApisScreen } from '@/components/apis/ApisScreen'
import { ApiEditorScreen } from '@/components/apis/ApiEditorScreen'
import { HomeScreen } from './screens/HomeScreen'
import { ModulePlaceholderScreen } from './screens/ModulePlaceholderScreen'
import { NodeEditorScreen } from './screens/NodeEditorScreen'
import { NodesScreen } from './screens/NodesScreen'
import { NotFoundScreen } from './screens/NotFoundScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { TemplatesScreen } from './screens/TemplatesScreen'

/** Raíz de la isla React que se monta con `client:only="react"` en `/app/*`. */
export default function App() {
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
    return () => window.removeEventListener('load', register)
  }, [])

  return (
    <ToastProvider>
      <AppErrorBoundary>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/app" element={<HomeScreen />} />
              <Route path="/app/nodos" element={<NodesScreen />} />
              <Route path="/app/nodos/:id" element={<NodeEditorScreen />} />
              <Route path="/app/plantillas" element={<TemplatesScreen />} />
              <Route path="/app/playground" element={<PlaygroundScreen />} />
              <Route path="/app/apis" element={<ApisScreen />} />
              <Route path="/app/apis/:id" element={<ApiEditorScreen />} />
              <Route path="/app/github" element={<ModulePlaceholderScreen screen="github" />} />
              <Route path="/app/ajustes" element={<SettingsScreen />} />
              <Route path="*" element={<NotFoundScreen />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AppErrorBoundary>
    </ToastProvider>
  )
}
