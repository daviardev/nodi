import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, FileText, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { es } from '@/i18n/es'
import type { NodeSummary } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'
import { ImportFileButton } from '../ImportFileButton'
import { NodeCard } from '../NodeCard'
import { RenameNodeDialog } from '../RenameNodeDialog'
import { useNodeActions } from '../use-node-actions'

const copy = es.app.workspace.nodes

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function NodesScreen() {
  const status = useWorkspaceStore((state) => state.status)
  const nodes = useWorkspaceStore((state) => state.nodes)
  const init = useWorkspaceStore((state) => state.init)
  const openCreateSheet = useWorkspaceStore((state) => state.openCreateSheet)
  const [query, setQuery] = useState('')
  const [renameTarget, setRenameTarget] = useState<NodeSummary | null>(null)
  const { duplicate, requestDelete } = useNodeActions()

  useEffect(() => {
    void init()
  }, [init])

  const needle = normalize(query.trim())
  const filtered = needle
    ? nodes.filter((node) => {
        const formatLabel = es.common.formats[node.format]
        return normalize(node.name).includes(needle) || normalize(formatLabel).includes(needle)
      })
    : nodes

  const loading = status === 'idle' || status === 'loading'

  return (
    <div className="ws-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{es.app.screens.nodes.whisper}</span>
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

      {loading ? (
        <section className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </section>
      ) : status === 'error' ? (
        <EmptyState
          icon={<AlertTriangle size={20} aria-hidden="true" />}
          title={es.app.workspace.home.loadError}
          action={
            <Button variant="secondary" onClick={() => void init()}>
              {es.app.workspace.home.retry}
            </Button>
          }
        />
      ) : nodes.length === 0 ? (
        <EmptyState
          icon={<FileText size={20} aria-hidden="true" />}
          title={copy.emptyTitle}
          text={copy.emptyText}
          action={
            <div className="ws-empty-actions">
              <Button
                icon={<Plus size={15} aria-hidden="true" />}
                onClick={() => openCreateSheet()}
              >
                {es.app.workspace.home.createFirst}
              </Button>
              <Link to="/app/plantillas" className="ui-btn ui-btn--ghost ui-btn--md">
                {es.app.workspace.home.startFromTemplate}
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="ws-toolbar">
            <div className="ws-toolbar-search">
              <Search size={15} className="ws-toolbar-search-icon" aria-hidden="true" />
              <Input
                aria-label={copy.searchLabel}
                placeholder={copy.searchPlaceholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                type="search"
              />
            </div>
            <span className="ws-toolbar-count" aria-live="polite">
              {filtered.length} {copy.results}
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search size={20} aria-hidden="true" />}
              title={copy.noResultsTitle}
              text={copy.noResultsText}
              action={
                <Button variant="secondary" onClick={() => setQuery('')}>
                  {copy.searchLabel}
                </Button>
              }
            />
          ) : (
            <div className="ws-node-list">
              {filtered.map((node) => (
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
        </>
      )}

      <RenameNodeDialog node={renameTarget} onClose={() => setRenameTarget(null)} />
    </div>
  )
}
