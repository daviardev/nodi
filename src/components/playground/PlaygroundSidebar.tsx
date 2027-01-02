import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Copy, Download, Play, Plus, Star, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import {
  buildPostmanRequestsCollection,
  parseHarRequests,
  parseRequestsCollection,
  type NewSavedRequestInput,
  type SavedRequest
} from '@/domain/request'
import { downloadTextFile } from '@/storage'
import { usePlaygroundStore } from '@/stores/playground'

const copy = es.app.playground
const runnerCopy = es.app.runner

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function quotaMessage(code: string): string {
  if (code === 'quota_exceeded') return es.app.workspace.create.quotaError
  if (code === 'invalid_input') return copy.nameRequired
  return copy.saveError
}

export function PlaygroundSidebar() {
  const savedRequests = usePlaygroundStore((state) => state.savedRequests)
  const history = usePlaygroundStore((state) => state.history)
  const currentId = usePlaygroundStore((state) => state.current.id)
  const selectRequest = usePlaygroundStore((state) => state.selectRequest)
  const newRequest = usePlaygroundStore((state) => state.newRequest)
  const duplicateCurrent = usePlaygroundStore((state) => state.duplicateCurrent)
  const deleteSaved = usePlaygroundStore((state) => state.deleteSaved)
  const clearHistory = usePlaygroundStore((state) => state.clearHistory)
  const toggleHistoryFavorite = usePlaygroundStore((state) => state.toggleHistoryFavorite)
  const replayHistory = usePlaygroundStore((state) => state.replayHistory)
  const localApis = usePlaygroundStore((state) => state.localApis)
  const useLocalEndpoint = usePlaygroundStore((state) => state.useLocalEndpoint)
  const importRequests = usePlaygroundStore((state) => state.importRequests)
  const runnerRunning = usePlaygroundStore((state) => state.runnerRunning)
  const runCollection = usePlaygroundStore((state) => state.runCollection)
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [tab, setTab] = useState<'saved' | 'history' | 'local'>('saved')
  const [query, setQuery] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<SavedRequest | null>(null)
  const [deleting, setDeleting] = useState(false)
  const localEndpointCount = localApis.reduce((total, entry) => total + entry.endpoints.length, 0)

  const needle = normalize(query.trim())
  const filtered = useMemo(() => {
    if (needle.length === 0) return savedRequests
    return savedRequests.filter(
      (request) =>
        normalize(request.name).includes(needle) ||
        normalize(request.url).includes(needle) ||
        normalize(request.method).includes(needle) ||
        normalize(request.folder ?? '').includes(needle)
    )
  }, [savedRequests, needle])

  const grouped = useMemo(() => {
    const groups: Array<{ name: string; folder: string | null; items: SavedRequest[] }> = []
    const byFolder = new Map<string, SavedRequest[]>()
    for (const request of filtered) {
      const folder = request.folder?.trim() || null
      const name = folder ?? copy.noFolder
      let list = byFolder.get(name)
      if (!list) {
        list = []
        byFolder.set(name, list)
        groups.push({ name, folder, items: list })
      }
      list.push(request)
    }
    return groups
  }, [filtered])

  const handleImportFile = async (file: File) => {
    const text = await file.text()
    const isHar = file.name.toLowerCase().endsWith('.har') || /^\s*\{\s*"log"/.test(text)
    let requests: NewSavedRequestInput[]
    if (isHar) {
      const parsed = parseHarRequests(text)
      if (!parsed.ok) {
        toast(`${copy.importCollectionError} ${parsed.error}`, { tone: 'error' })
        return
      }
      requests = parsed.value
    } else {
      const parsed = parseRequestsCollection(text)
      if (!parsed.ok) {
        toast(`${copy.importCollectionError} ${parsed.error}`, { tone: 'error' })
        return
      }
      requests = parsed.value.requests
    }
    const result = await importRequests(requests)
    if (result.ok) {
      toast(`${copy.importedCollection}: ${result.value}`, { tone: 'success' })
    } else {
      toast(quotaMessage(result.code), { tone: 'error' })
    }
  }

  const handleExport = () => {
    if (savedRequests.length === 0) return
    const ok = downloadTextFile(
      'nodi-coleccion.json',
      JSON.stringify(buildPostmanRequestsCollection(savedRequests, 'Nodi'), null, 2),
      'application/json'
    )
    toast(ok ? copy.exportedCollection : copy.exportCollectionError, {
      tone: ok ? 'success' : 'error'
    })
  }

  const handleDuplicate = async () => {
    const result = await duplicateCurrent()
    if (result.ok) toast(copy.duplicatedToast, { tone: 'success' })
    else toast(quotaMessage(result.code), { tone: 'error' })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteSaved(deleteTarget.id)
    setDeleting(false)
    setDeleteTarget(null)
    if (result.ok) toast(copy.deletedToast, { tone: 'success' })
    else
      toast(result.code === 'quota_exceeded' ? quotaMessage(result.code) : copy.deleteError, {
        tone: 'error'
      })
  }

  return (
    <section className="pg-sidebar" aria-label={copy.sidebarLabel}>
      <Tabs
        label={copy.sidebarLabel}
        value={tab}
        onChange={(id) => setTab(id as 'saved' | 'history' | 'local')}
        items={[
          { id: 'saved', label: `${copy.tabsSaved} (${savedRequests.length})` },
          { id: 'history', label: `${copy.tabsHistory} (${history.length})` },
          { id: 'local', label: `${copy.localApis.tab} (${localEndpointCount})` }
        ]}
      />

      {tab === 'saved' ? (
        <>
          <div className="pg-sidebar-actions">
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={14} aria-hidden="true" />}
              onClick={() => newRequest()}
            >
              {copy.newRequest}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Copy size={14} aria-hidden="true" />}
              onClick={() => void handleDuplicate()}
            >
              {copy.duplicate}
            </Button>
          </div>
          <div className="pg-sidebar-tools">
            <Button
              variant="ghost"
              size="sm"
              icon={<Upload size={14} aria-hidden="true" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {copy.importCollection}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Download size={14} aria-hidden="true" />}
              disabled={savedRequests.length === 0}
              onClick={handleExport}
            >
              {copy.exportCollection}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Play size={14} aria-hidden="true" />}
              disabled={savedRequests.length === 0 || runnerRunning}
              onClick={() => void runCollection({ scope: runnerCopy.allScope })}
            >
              {runnerRunning ? runnerCopy.running : runnerCopy.runAll}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json,.har"
              className="sr-only"
              aria-label={copy.importCollectionAria}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void handleImportFile(file)
              }}
            />
          </div>
          <Input
            type="search"
            aria-label={copy.searchLabel}
            placeholder={copy.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {savedRequests.length === 0 ? (
            <EmptyState
              className="pg-sidebar-empty"
              title={copy.savedEmptyTitle}
              text={copy.savedEmptyText}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              className="pg-sidebar-empty"
              title={copy.noResultsTitle}
              text={copy.noResultsText}
            />
          ) : (
            <div className="pg-saved-groups">
              {grouped.map((group) => (
                <section key={group.name} className="pg-folder">
                  <div className="pg-folder-head">
                    <h3 className="pg-folder-title">{group.name}</h3>
                    <IconButton
                      label={`${runnerCopy.runFolder}: ${group.name}`}
                      size="sm"
                      disabled={runnerRunning}
                      onClick={() =>
                        void runCollection({ folder: group.folder, scope: group.name })
                      }
                    >
                      <Play size={12} aria-hidden="true" />
                    </IconButton>
                  </div>
                  <ul className="pg-saved-list">
                    {group.items.map((request) => (
                      <li key={request.id}>
                        <div
                          className={`pg-saved-row${request.id === currentId ? ' is-active' : ''}`}
                        >
                          <button
                            type="button"
                            className="pg-saved-main"
                            aria-label={`${request.method} ${request.name}`}
                            onClick={() => void selectRequest(request.id)}
                          >
                            <span className="pg-method-badge" data-method={request.method}>
                              {request.method}
                            </span>
                            <span className="pg-saved-info">
                              <span className="pg-saved-name">{request.name}</span>
                              <span className="pg-saved-url">{request.url || '—'}</span>
                            </span>
                            {request.mock ? (
                              <span className="pg-saved-mock">{copy.mockBadge}</span>
                            ) : null}
                          </button>
                          <IconButton
                            label={`${copy.delete} ${request.name}`}
                            size="sm"
                            variant="danger"
                            onClick={() => setDeleteTarget(request)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      ) : tab === 'history' ? (
        <>
          {history.length > 0 ? (
            <div className="pg-history-head">
              <Button variant="ghost" size="sm" onClick={clearHistory}>
                {copy.historyClear}
              </Button>
            </div>
          ) : null}
          {history.length === 0 ? (
            <EmptyState
              className="pg-sidebar-empty"
              title={copy.tabsHistory}
              text={copy.historyEmpty}
            />
          ) : (
            <ul className="pg-history-list">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className={`pg-history-item${entry.favorite ? ' is-favorite' : ''}`}
                >
                  <span className="pg-method-badge" data-method={entry.method}>
                    {entry.method}
                  </span>
                  <button
                    type="button"
                    className="pg-history-info"
                    title={copy.historyReplay}
                    aria-label={`${copy.historyReplay}: ${entry.name}`}
                    onClick={() => replayHistory(entry.id)}
                  >
                    <span className="pg-history-name">{entry.name}</span>
                    <span className="pg-history-url">{entry.url}</span>
                    <span className="pg-history-meta">
                      {entry.local ? (
                        <span className="pg-history-local">{copy.localApis.sandboxBadge}</span>
                      ) : null}
                      {entry.status !== null ? (
                        <>
                          <span className={`pg-history-status${entry.ok ? ' is-ok' : ' is-error'}`}>
                            {entry.status} {entry.statusText ?? ''}
                          </span>
                          <span>{entry.durationMs} ms</span>
                        </>
                      ) : (
                        <span className="pg-history-status is-error">
                          {entry.error ?? copy.deleteError}
                        </span>
                      )}
                    </span>
                  </button>
                  <IconButton
                    label={
                      entry.favorite
                        ? `${copy.historyUnfavorite}: ${entry.name}`
                        : `${copy.historyFavorite}: ${entry.name}`
                    }
                    size="sm"
                    className="pg-history-fav"
                    onClick={() => toggleHistoryFavorite(entry.id)}
                  >
                    <Star
                      size={14}
                      fill={entry.favorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className="pg-tab-hint">{copy.localApis.hint}</p>
          {localApis.length === 0 ? (
            <EmptyState
              className="pg-sidebar-empty"
              title={copy.localApis.emptyTitle}
              text={copy.localApis.emptyText}
              action={
                <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/app/apis">
                  {copy.localApis.goTo}
                </Link>
              }
            />
          ) : (
            <div className="pg-local-list">
              {localApis.map(({ api, endpoints }) => (
                <section key={api.id} className="pg-local-api">
                  <header className="pg-local-api-head">
                    <span className="pg-local-api-name">{api.name}</span>
                    <code>/api/d/{api.slug}</code>
                  </header>
                  {endpoints.length === 0 ? (
                    <p className="pg-local-empty">{copy.localApis.noEndpoints}</p>
                  ) : (
                    <ul className="pg-local-endpoints">
                      {endpoints.map((endpoint) => (
                        <li key={endpoint.id}>
                          <button
                            type="button"
                            className="pg-local-endpoint"
                            aria-label={`${endpoint.method} ${endpoint.name}`}
                            onClick={() => void useLocalEndpoint(api.id, endpoint.id)}
                          >
                            <span className="pg-method-badge" data-method={endpoint.method}>
                              {endpoint.method}
                            </span>
                            <span className="pg-local-endpoint-info">
                              <span className="pg-local-endpoint-name">{endpoint.name}</span>
                              <code className="pg-local-endpoint-path">{endpoint.path}</code>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.deleteTitle}
        text={deleteTarget ? `«${deleteTarget.name}» — ${copy.deleteText}` : copy.deleteText}
        confirmLabel={copy.deleteConfirm}
        cancelLabel={copy.deleteCancel}
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null)
        }}
        onConfirm={() => void handleDelete()}
      />
    </section>
  )
}
