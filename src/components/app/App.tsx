import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { ToastProvider } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'
import { AppShell } from './AppShell'
import { AppErrorBoundary } from './AppErrorBoundary'
import { PwaPrompts } from './PwaPrompts'
import { HomeScreen } from './screens/HomeScreen'

const NodesScreen = lazy(() =>
  import('./screens/NodesScreen').then((module) => ({ default: module.NodesScreen }))
)
const NodeEditorScreen = lazy(() =>
  import('./screens/NodeEditorScreen').then((module) => ({ default: module.NodeEditorScreen }))
)
const TemplatesScreen = lazy(() =>
  import('./screens/TemplatesScreen').then((module) => ({ default: module.TemplatesScreen }))
)
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((module) => ({ default: module.SettingsScreen }))
)
const ModulePlaceholderScreen = lazy(() =>
  import('./screens/ModulePlaceholderScreen').then((module) => ({
    default: module.ModulePlaceholderScreen
  }))
)
const NotFoundScreen = lazy(() =>
  import('./screens/NotFoundScreen').then((module) => ({ default: module.NotFoundScreen }))
)
const PlaygroundScreen = lazy(() =>
  import('@/components/playground/PlaygroundScreen').then((module) => ({
    default: module.PlaygroundScreen
  }))
)
const ApisScreen = lazy(() =>
  import('@/components/apis/ApisScreen').then((module) => ({ default: module.ApisScreen }))
)
const ApiEditorScreen = lazy(() =>
  import('@/components/apis/ApiEditorScreen').then((module) => ({
    default: module.ApiEditorScreen
  }))
)

/** Raíz de la isla React que se monta con `client:only="react"` en `/app/*`. */
export default function App() {
  const language = useWorkspaceStore((state) => state.settings.language)
  const routeFallback = (
    <div className="app-route-loading" role="status" aria-live="polite">
      <span className="ws-loading-dot" aria-hidden="true" />
      {es.common.loading}
    </div>
  )
  return (
    <ToastProvider>
      <AppErrorBoundary>
        <BrowserRouter>
          <AppShell key={language}>
            <Suspense fallback={routeFallback}>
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
            </Suspense>
          </AppShell>
          <PwaPrompts />
        </BrowserRouter>
      </AppErrorBoundary>
    </ToastProvider>
  )
}
