import { useEffect, useState } from 'react'
import { Download, Replace, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { AlertTriangle, FileText, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import type { NodeSummary } from '@/storage'
import { downloadTextFile } from '@/storage'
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
  const loadNode = useWorkspaceStore((state) => state.loadNode)
  const deleteNodes = useWorkspaceStore((state) => state.deleteNodes)
  const replaceInNodes = useWorkspaceStore((state) => state.replaceInNodes)
  const openCreateSheet = useWorkspaceStore((state) => state.openCreateSheet)
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'recent' | 'name' | 'format'>('recent')
  const [formatFilter, setFormatFilter] = useState<'all' | FormatId>('all')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [replaceOpen, setReplaceOpen] = useState(false)
  const [replaceQuery, setReplaceQuery] = useState('')
  const [replaceWith, setReplaceWith] = useState('')
  const [replacing, setReplacing] = useState(false)
  const [renameTarget, setRenameTarget] = useState<NodeSummary | null>(null)
  const { duplicate, requestDelete } = useNodeActions()

  useEffect(() => {
    void init()
  }, [init])

  const needle = normalize(query.trim())
  const filtered = nodes
    .filter((node) => {
      if (formatFilter !== 'all' && node.format !== formatFilter) return false
      if (!needle) return true
      const formatLabel = es.common.formats[node.format]
      return normalize(node.name).includes(needle) || normalize(formatLabel).includes(needle)
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      if (sort === 'format') {
        const byFormat = a.format.localeCompare(b.format)
        return byFormat !== 0 ? byFormat : a.name.localeCompare(b.name)
      }
      return b.updatedAt.localeCompare(a.updatedAt)
    })

  const selectedVisible = filtered.filter((node) => selectedIds.has(node.id))
  const allVisibleSelected = filtered.length > 0 && selectedVisible.length === filtered.length

  const toggleSelected = (id: string, selected: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (selected) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    setSelectedIds((current) => {
      if (allVisibleSelected) {
        const next = new Set(current)
        for (const node of filtered) next.delete(node.id)
        return next
      }
      const next = new Set(current)
      for (const node of filtered) next.add(node.id)
      return next
    })
  }

  const handleBulkExport = async () => {
    const nodesData = []
    for (const id of selectedIds) {
      const loaded = await loadNode(id)
      if (loaded.ok && loaded.value) nodesData.push(loaded.value)
    }
    const ok = downloadTextFile(
      'nodos-seleccionados.json',
      JSON.stringify({ kind: 'nodi-nodes', version: 1, nodes: nodesData }, null, 2),
      'application/json'
    )
    toast(ok ? copy.bulkExported : es.app.editor.export.error, {
      tone: ok ? 'success' : 'error',
      detail: `${nodesData.length}`
    })
  }

  const handleBulkDelete = async () => {
    if (bulkBusy) return
    setBulkBusy(true)
    const ids = Array.from(selectedIds)
    const result = await deleteNodes(ids)
    setBulkBusy(false)
    setBulkDeleteOpen(false)
    if (result.ok) {
      setSelectedIds(new Set())
      toast(copy.bulkDeleted, { tone: 'success', detail: `${result.value}` })
    } else {
      toast(es.app.workspace.delete.error, { tone: 'error' })
    }
  }

  const handleReplaceAllNodes = async () => {
    if (replacing || replaceQuery.trim().length === 0) return
    setReplacing(true)
    const result = await replaceInNodes(replaceQuery, replaceWith)
    setReplacing(false)
    if (!result.ok) {
      toast(es.app.workspace.delete.error, { tone: 'error' })
      return
    }
    setReplaceOpen(false)
    if (result.value.replacements === 0) {
      toast(copy.replaceNone, { tone: 'warning' })
      return
    }
    toast(copy.replaceDone, {
      tone: 'success',
      detail: copy.replaceSummary
        .replace('{replacements}', String(result.value.replacements))
        .replace('{nodes}', String(result.value.nodes))
    })
  }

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
            <div className="ws-toolbar-filters">
              <Select
                label={copy.filterLabel}
                value={formatFilter}
                options={[
                  { value: 'all', label: copy.filterAll },
                  ...FORMAT_IDS.map((format) => ({
                    value: format,
                    label: es.common.formats[format]
                  }))
                ]}
                onChange={(event) => setFormatFilter(event.target.value as 'all' | FormatId)}
                fieldClassName="ws-toolbar-select"
              />
              <Select
                label={copy.sortLabel}
                value={sort}
                options={[
                  { value: 'recent', label: copy.sortRecent },
                  { value: 'name', label: copy.sortName },
                  { value: 'format', label: copy.sortFormat }
                ]}
                onChange={(event) => setSort(event.target.value as 'recent' | 'name' | 'format')}
                fieldClassName="ws-toolbar-select"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<Replace size={14} aria-hidden="true" />}
              onClick={() => {
                setReplaceQuery('')
                setReplaceWith('')
                setReplaceOpen(true)
              }}
            >
              {copy.replaceButton}
            </Button>
            <span className="ws-toolbar-count" aria-live="polite">
              {filtered.length} {copy.results}
            </span>
          </div>

          <div className="ws-selection-bar">
            <label className="ws-select-all">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                aria-label={copy.selectAll}
              />
              <span>{allVisibleSelected ? copy.clearSelection : copy.selectAll}</span>
            </label>
            {selectedIds.size > 0 ? (
              <>
                <span className="ws-toolbar-count">
                  {selectedIds.size} {copy.selectedCount}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download size={14} aria-hidden="true" />}
                  onClick={() => void handleBulkExport()}
                >
                  {copy.bulkExport}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  {copy.bulkDelete}
                </Button>
              </>
            ) : null}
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
                  selectable
                  selected={selectedIds.has(node.id)}
                  onSelectChange={(selected) => toggleSelected(node.id, selected)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <RenameNodeDialog node={renameTarget} onClose={() => setRenameTarget(null)} />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title={copy.confirmBulkTitle}
        text={copy.confirmBulkText}
        confirmLabel={copy.confirmBulkConfirm}
        cancelLabel={es.common.cancel}
        loading={bulkBusy}
        onCancel={() => {
          if (!bulkBusy) setBulkDeleteOpen(false)
        }}
        onConfirm={() => void handleBulkDelete()}
      />

      <Dialog
        open={replaceOpen}
        onClose={() => setReplaceOpen(false)}
        title={copy.replaceTitle}
        description={copy.replaceDescription}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReplaceOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={replacing}
              disabled={replaceQuery.trim().length === 0}
              onClick={() => void handleReplaceAllNodes()}
            >
              {copy.replaceSubmit}
            </Button>
          </>
        }
      >
        <div className="ws-form">
          <Input
            label={copy.replaceFind}
            value={replaceQuery}
            onChange={(event) => setReplaceQuery(event.target.value)}
          />
          <Input
            label={copy.replaceWith}
            value={replaceWith}
            onChange={(event) => setReplaceWith(event.target.value)}
          />
        </div>
      </Dialog>
    </div>
  )
}
