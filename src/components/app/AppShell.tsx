import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import {
  Braces,
  FileText,
  GitBranch,
  Home,
  LayoutTemplate,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Settings,
  Sun,
  Upload,
  X
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { useWorkspaceStore } from '@/stores/workspace'
import { BrandLogo } from './BrandLogo'
import { RecoveryBanner } from './RecoveryBanner'

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((module) => ({ default: module.CommandPalette }))
)
const CreateNodeSheet = lazy(() =>
  import('./CreateNodeSheet').then((module) => ({ default: module.CreateNodeSheet }))
)
const ShortcutsDialog = lazy(() =>
  import('./ShortcutsDialog').then((module) => ({ default: module.ShortcutsDialog }))
)
const WorkspaceDialogs = lazy(() =>
  import('./WorkspaceDialogs').then((module) => ({ default: module.WorkspaceDialogs }))
)

interface AppShellProps {
  children: ReactNode
}

const { shell, nav, breadcrumb } = es.app

function getNavItems() {
  return [
    { to: '/app', label: nav.home, icon: Home, end: true },
    { to: '/app/nodos', label: nav.nodes, icon: FileText, end: false },
    { to: '/app/plantillas', label: nav.templates, icon: LayoutTemplate, end: false },
    { to: '/app/playground', label: nav.playground, icon: Send, end: false },
    { to: '/app/apis', label: nav.apis, icon: Braces, end: false },
    { to: '/app/github', label: nav.github, icon: GitBranch, end: false },
    { to: '/app/ajustes', label: nav.settings, icon: Settings, end: false }
  ]
}

function getBreadcrumb(pathname: string): { section: string; crumb: string } {
  if (pathname.startsWith('/app/nodos/'))
    return { section: breadcrumb.nodes, crumb: breadcrumb.node }
  if (pathname.startsWith('/app/nodos'))
    return { section: breadcrumb.nodes, crumb: breadcrumb.nodes }
  if (pathname.startsWith('/app/plantillas')) {
    return { section: breadcrumb.templates, crumb: breadcrumb.templates }
  }
  if (pathname.startsWith('/app/playground')) {
    return { section: breadcrumb.playground, crumb: breadcrumb.playground }
  }
  if (pathname.startsWith('/app/apis/'))
    return { section: breadcrumb.apis, crumb: breadcrumb.api ?? breadcrumb.apis }
  if (pathname.startsWith('/app/apis')) return { section: breadcrumb.apis, crumb: breadcrumb.apis }
  if (pathname.startsWith('/app/github')) {
    return { section: breadcrumb.github, crumb: breadcrumb.github }
  }
  if (pathname.startsWith('/app/ajustes')) {
    return { section: breadcrumb.settings, crumb: breadcrumb.settings }
  }
  if (pathname === '/app' || pathname === '/app/') {
    return { section: breadcrumb.home, crumb: breadcrumb.home }
  }
  return { section: breadcrumb.notFound, crumb: breadcrumb.notFound }
}

export function AppShell({ children }: AppShellProps) {
  const navItems = getNavItems()
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const initWorkspace = useWorkspaceStore((state) => state.init)
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)
  const updateSettings = useWorkspaceStore((state) => state.updateSettings)
  const resolvedTheme = useWorkspaceStore((state) => state.resolvedTheme)
  const createSheetOpen = useWorkspaceStore((state) => state.createSheetOpen)
  const hasDeleteTarget = useWorkspaceStore((state) => state.deleteTarget !== null)
  const hasQuotaDialog = useWorkspaceStore((state) => state.quota !== null)
  const authNoticeOpen = useWorkspaceStore((state) => state.authNoticeOpen)

  useEffect(() => {
    void initWorkspace()
  }, [initWorkspace])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => useWorkspaceStore.getState().refreshTheme()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onShortcuts = () => setShortcutsOpen(true)
    window.addEventListener('nodi:shortcuts', onShortcuts)
    return () => window.removeEventListener('nodi:shortcuts', onShortcuts)
  }, [])

  useEffect(() => {
    let depth = 0
    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes('Files')
    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      depth += 1
      setDragActive(true)
    }
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragActive(false)
    }
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      depth = 0
      setDragActive(false)
      const file = event.dataTransfer?.files?.[0]
      if (!file) return
      const importCopy = es.app.editor.import
      const handleFile = async () => {
        const { MAX_IMPORT_FILE_BYTES, parseImportedFile } = await import('@/lib/node-io')
        if (file.size > MAX_IMPORT_FILE_BYTES) {
          toast(importCopy.tooBig, { tone: 'error' })
          return
        }
        let text: string
        try {
          text = await file.text()
        } catch {
          toast(importCopy.readError, { tone: 'error' })
          return
        }
        const parsed = parseImportedFile(file.name, text)
        if (!parsed.ok) {
          toast(`${importCopy.errorTitle}: ${localizeMessage(parsed.error.message)}`, {
            tone: 'error'
          })
          return
        }
        const created = await useWorkspaceStore.getState().createNode({
          name: parsed.value.name,
          format: parsed.value.format,
          data: parsed.value.data
        })
        if (!created.ok) {
          toast(created.code === 'quota_exceeded' ? importCopy.quota : importCopy.genericError, {
            tone: 'error'
          })
          return
        }
        if (parsed.value.warnings.length > 0) {
          toast(`${importCopy.warningsTitle} · ${parsed.value.name}`, {
            tone: 'warning',
            detail: parsed.value.name
          })
        } else {
          toast(importCopy.created, { tone: 'success', detail: parsed.value.name })
        }
        navigate(`/app/nodos/${created.value.id}`)
      }
      void handleFile()
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [navigate, toast])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      if (mod && key === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (event.key === 'Escape' && mobileOpen) {
        setMobileOpen(false)
        return
      }
      const target = event.target
      const editable =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (editable) return

      if (event.key === '?' && !mod) {
        event.preventDefault()
        setShortcutsOpen(true)
        return
      }

      if (mod && key === 'n') {
        event.preventDefault()
        useWorkspaceStore.getState().openCreateSheet()
        return
      }
      const isEditor = location.pathname.startsWith('/app/nodos/')
      if (isEditor && mod && key === 'e') {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('nodi:export-node'))
        return
      }
      if (isEditor && mod && key === 's') {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('nodi:save-node'))
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen, location.pathname])

  const { section, crumb } = getBreadcrumb(location.pathname)

  return (
    <div
      className={`app-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}
    >
      <a className="skip-link" href="#app-contenido">
        {shell.skipToContent}
      </a>

      {mobileOpen ? (
        <button
          type="button"
          className="app-sidebar-overlay"
          aria-label={shell.closeMenu}
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside className="app-sidebar" id="app-sidebar" aria-label={shell.navLabel}>
        <div className="app-sidebar-head">
          <Link to="/app" className="app-brand" aria-label={`${es.app.name} · ${nav.home}`}>
            <BrandLogo className="app-brand-logo" />
            <span className="app-brand-name">{es.app.name}</span>
          </Link>
          <button
            type="button"
            className="app-icon-btn app-sidebar-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? shell.expandSidebar : shell.collapseSidebar}
            aria-expanded={!collapsed}
            aria-controls="app-sidebar"
            title={collapsed ? shell.expandSidebar : shell.collapseSidebar}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <button
            type="button"
            className="app-icon-btn app-sidebar-close-mobile"
            onClick={() => setMobileOpen(false)}
            aria-label={shell.closeMenu}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="app-nav" aria-label={shell.navLabel}>
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `app-nav-link${isActive ? ' is-active' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="app-nav-label">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="app-sidebar-foot">
          <div className="app-guest-card">
            <span className="app-guest-dot" aria-hidden="true" />
            <div className="app-guest-text">
              <strong>{shell.guestBadge}</strong>
              <span>{shell.guestNote}</span>
              <button type="button" className="app-guest-connect" onClick={() => openAuthNotice()}>
                {es.app.workspace.home.connectGithub}
              </button>
            </div>
          </div>
          <a className="app-sidebar-back" href="/">
            <span aria-hidden="true">←</span>
            <span className="app-nav-label">{shell.backHome}</span>
          </a>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <button
              type="button"
              className="app-icon-btn app-mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label={shell.openMenu}
              aria-controls="app-sidebar"
              aria-expanded={mobileOpen}
            >
              <Menu size={18} />
            </button>
            <nav className="app-breadcrumb" aria-label="Miga de pan">
              {crumb === breadcrumb.home ? (
                <>
                  <span className="app-breadcrumb-current">{breadcrumb.home}</span>
                  <span className="sr-only" aria-current="page">
                    {breadcrumb.home}
                  </span>
                </>
              ) : (
                <>
                  <Link to="/app" className="app-breadcrumb-link">
                    {breadcrumb.home}
                  </Link>
                  <span aria-hidden="true">/</span>
                  {section !== crumb ? (
                    <>
                      <span className="app-breadcrumb-link">{section}</span>
                      <span aria-hidden="true">/</span>
                      <span aria-current="page" className="app-breadcrumb-current">
                        {crumb}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="app-breadcrumb-current">{crumb}</span>
                      <span className="sr-only" aria-current="page">
                        {crumb}
                      </span>
                    </>
                  )}
                </>
              )}
            </nav>
          </div>

          <div className="app-topbar-right">
            <button
              type="button"
              className="app-icon-btn app-theme-toggle"
              onClick={() =>
                void updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={resolvedTheme === 'dark' ? shell.themeToLight : shell.themeToDark}
              title={resolvedTheme === 'dark' ? shell.themeToLight : shell.themeToDark}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </button>
            <span className="app-status-badge" title={shell.guestBadge}>
              <span className="app-status-dot" aria-hidden="true" />
              {shell.localBadge}
            </span>
            <button
              type="button"
              className="app-search-trigger"
              onClick={() => setPaletteOpen(true)}
              aria-label={`${shell.searchButton} ${shell.searchShortcutHint}`}
            >
              <Search size={15} aria-hidden="true" />
              <span className="app-search-trigger-text">{shell.searchButton}</span>
              <kbd>{shell.searchShortcutHint}</kbd>
            </button>
            <Link
              to="/app?nuevo=1"
              className="app-primary-btn app-topbar-create"
              aria-label={shell.createNode}
            >
              <Plus size={16} aria-hidden="true" />
              <span>{shell.createNode}</span>
            </Link>
          </div>
        </header>

        <main id="app-contenido" className="app-content">
          <div className="app-content-inner">
            <RecoveryBanner />
            {children}
          </div>
        </main>
      </div>

      <Suspense fallback={null}>
        {paletteOpen ? (
          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        ) : null}
        {shortcutsOpen ? (
          <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        ) : null}
        {createSheetOpen ? <CreateNodeSheet /> : null}
        {hasDeleteTarget || hasQuotaDialog || authNoticeOpen ? <WorkspaceDialogs /> : null}
      </Suspense>
      {dragActive ? (
        <div className="app-drop-overlay" role="status" aria-live="polite">
          <Upload size={28} aria-hidden="true" />
          <strong>{es.app.editor.import.dropTitle}</strong>
          <span>{es.app.editor.import.dropHint}</span>
        </div>
      ) : null}
    </div>
  )
}
