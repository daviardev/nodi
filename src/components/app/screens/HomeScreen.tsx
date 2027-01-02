import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  AlertTriangle,
  ArrowRight,
  Braces,
  GitBranch,
  LayoutTemplate,
  Plus,
  Send,
  Settings,
  Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { getTemplateById } from '@/domain/node/templates'
import { es } from '@/i18n/app-es'
import type { NodeSummary } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'
import { BackupReminderBanner } from '../BackupReminderBanner'
import { GuestBanner } from '../GuestBanner'
import { ImportFileButton } from '../ImportFileButton'
import { NodeCard } from '../NodeCard'
import { RenameNodeDialog } from '../RenameNodeDialog'
import { StorageMeter } from '../StorageMeter'
import { TemplateGallery } from '../TemplateGallery'
import { useNodeActions } from '../use-node-actions'

const copy = es.app.workspace.home

function getQuickLinks() {
  return [
    { to: '/app/playground', label: copy.quick.playground, icon: Send },
    { to: '/app/apis', label: copy.quick.apis, icon: Braces },
    { to: '/app/github', label: copy.quick.github, icon: GitBranch },
    { to: '/app/ajustes', label: copy.quick.settings, icon: Settings }
  ]
}

export function HomeScreen() {
  const quickLinks = getQuickLinks()
  const status = useWorkspaceStore((state) => state.status)
  const nodes = useWorkspaceStore((state) => state.nodes)
  const lastError = useWorkspaceStore((state) => state.lastError)
  const init = useWorkspaceStore((state) => state.init)
  const openCreateSheet = useWorkspaceStore((state) => state.openCreateSheet)
  const [searchParams, setSearchParams] = useSearchParams()
  const [renameTarget, setRenameTarget] = useState<NodeSummary | null>(null)
  const { duplicate, requestDelete } = useNodeActions()

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (searchParams.get('nuevo') === '1') {
      openCreateSheet()
      setSearchParams({}, { replace: true })
      return
    }
    const templateId = searchParams.get('plantilla')
    if (templateId && getTemplateById(templateId)) {
      openCreateSheet(templateId)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, openCreateSheet, setSearchParams])

  const recent = nodes.slice(0, 5)
  const showLoading = status === 'idle' || status === 'loading'

  return (
    <div className="ws-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{es.app.screens.home.whisper}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
        <div className="ws-page-actions">
          <ImportFileButton />
          <Button
            variant="primary"
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={() => openCreateSheet()}
          >
            {es.app.workspace.create.title}
          </Button>
        </div>
      </header>

      <GuestBanner />
      <BackupReminderBanner />

      {showLoading ? (
        <section className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </section>
      ) : status === 'error' ? (
        <EmptyState
          icon={<AlertTriangle size={20} aria-hidden="true" />}
          title={copy.loadError}
          text={lastError ?? undefined}
          action={
            <Button variant="secondary" onClick={() => void init()}>
              {copy.retry}
            </Button>
          }
        />
      ) : (
        <div className="ws-dash-grid">
          <div className="ws-dash-main">
            <section aria-labelledby="ws-recent-title">
              <div className="ws-section-head">
                <h2 id="ws-recent-title">{copy.recentTitle}</h2>
                {nodes.length > 0 ? (
                  <Link to="/app/nodos" className="ws-section-link">
                    {copy.seeAll}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
              {nodes.length === 0 ? (
                <EmptyState
                  icon={<Sparkles size={20} aria-hidden="true" />}
                  title={copy.recentEmptyTitle}
                  text={copy.recentEmptyText}
                  action={
                    <div className="ws-empty-actions">
                      <Button
                        icon={<Plus size={15} aria-hidden="true" />}
                        onClick={() => openCreateSheet()}
                      >
                        {copy.createFirst}
                      </Button>
                      <Link to="/app/plantillas" className="ui-btn ui-btn--ghost ui-btn--md">
                        <LayoutTemplate size={15} aria-hidden="true" />
                        {copy.startFromTemplate}
                      </Link>
                    </div>
                  }
                />
              ) : (
                <div className="ws-node-list">
                  {recent.map((node) => (
                    <NodeCard
                      key={node.id}
                      node={node}
                      onRename={setRenameTarget}
                      onDuplicate={(item) => void duplicate(item)}
                      onDelete={requestDelete}
                    />
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="ws-templates-title">
              <div className="ws-section-head">
                <h2 id="ws-templates-title">{copy.templatesTitle}</h2>
                <Link to="/app/plantillas" className="ws-section-link">
                  {copy.templatesAll}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <TemplateGallery limit={3} />
            </section>
          </div>

          <aside className="ws-dash-side">
            <StorageMeter />

            <section className="ws-card ws-quick" aria-labelledby="ws-quick-title">
              <div className="ws-card-head">
                <h2 id="ws-quick-title">{copy.quickTitle}</h2>
              </div>
              <ul className="ws-quick-list">
                {quickLinks.map((link) => {
                  const Icon = link.icon
                  return (
                    <li key={link.to}>
                      <Link to={link.to} className="ws-quick-link">
                        <Icon size={16} aria-hidden="true" />
                        <span>{link.label}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          </aside>
        </div>
      )}

      <RenameNodeDialog node={renameTarget} onClose={() => setRenameTarget(null)} />
    </div>
  )
}
