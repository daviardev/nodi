import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  ClipboardPaste,
  Code2,
  Download,
  History,
  LayoutTemplate,
  ListTree,
  Network,
  PanelRight,
  Redo2,
  ShieldCheck,
  Table2,
  Trash2,
  Undo2
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { parseFormat, serializeFormat } from '@/domain/formats'
import { validateJsonSchema, type JsonSchemaIssue } from '@/domain/node/json-schema'
import { inferJsonSchema } from '@/domain/node/json-schema-infer'
import { diffTrees, TREE_DIFF_LIMIT } from '@/domain/node/diff'
import { formatGraphValue } from '@/domain/node/graph-layout'
import { formatPath } from '@/domain/node/path'
import { BUILT_IN_TEMPLATES } from '@/domain/node/templates'
import { FORMAT_IDS, type DataValue, type FormatId, type NodeVersion } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { formatDateTime } from '@/lib/format'
import { buildExportFile } from '@/lib/node-io'
import { formatBytes, downloadTextFile, utf8ByteLength } from '@/storage'
import { useEditorStore } from '@/stores/editor'
import { useWorkspaceStore } from '@/stores/workspace'
import { CodePanel } from '../editor/CodePanel'
import { EditorSidePanel } from '../editor/EditorSidePanel'
import { FormatLossDialog, type PendingFormatChange } from '../editor/FormatLossDialog'
import { GraphView } from '../editor/GraphView'
import { TableView } from '../editor/TableView'
import { TreeView } from '../editor/TreeView'
import { displayFieldCount } from '../editor/tree-utils'
import { ImportFileButton } from '../ImportFileButton'
import { SaveTemplateDialog } from '../SaveTemplateDialog'
import { ScreenPlaceholder } from './ScreenPlaceholder'

type EditorView = 'tree' | 'table' | 'code' | 'graph'

const copy = es.app.editor
const editorCopy = es.app.editor

const formatTabs = FORMAT_IDS.map((format) => ({
  id: format,
  label: es.common.formats[format]
}))

const viewTabs = [
  { id: 'tree', label: copy.views.tree, icon: <ListTree size={15} aria-hidden="true" /> },
  { id: 'table', label: copy.views.table, icon: <Table2 size={15} aria-hidden="true" /> },
  { id: 'code', label: copy.views.code, icon: <Code2 size={15} aria-hidden="true" /> },
  { id: 'graph', label: copy.views.graph, icon: <Network size={15} aria-hidden="true" /> }
]

function saveErrorMessage(saveError: string | null): string {
  if (saveError === 'quota_exceeded') return copy.save.quota
  if (saveError === 'conflict') return copy.save.conflict
  return copy.save.unknown
}

function VersionDiff({ before, after }: { before: DataValue; after: DataValue }) {
  const entries = diffTrees(before, after)
  if (entries.length === 0) return <p>{editorCopy.history.diffEmpty}</p>
  return (
    <ul>
      {entries.slice(0, 20).map((entry, index) => (
        <li key={`${index}-${formatPath(entry.path)}`} data-kind={entry.kind}>
          <span className="ed-diff-kind">
            {entry.kind === 'added'
              ? editorCopy.history.diffAdded
              : entry.kind === 'removed'
                ? editorCopy.history.diffRemoved
                : editorCopy.history.diffChanged}
          </span>
          <code>{formatPath(entry.path) || editorCopy.tree.rootLabel}</code>
          {entry.kind !== 'added' ? (
            <span className="ed-diff-before">{formatGraphValue(entry.before ?? null)}</span>
          ) : null}
          {entry.kind !== 'removed' ? (
            <span className="ed-diff-after">{formatGraphValue(entry.after ?? null)}</span>
          ) : null}
        </li>
      ))}
      {entries.length > 20 || entries.length >= TREE_DIFF_LIMIT ? (
        <li className="ed-diff-more">{editorCopy.history.diffMore}</li>
      ) : null}
    </ul>
  )
}

export function NodeEditorScreen() {
  const { id } = useParams<{ id: string }>()
  const status = useEditorStore((state) => state.status)
  const node = useEditorStore((state) => state.node)
  const loadError = useEditorStore((state) => state.loadError)
  const past = useEditorStore((state) => state.past)
  const future = useEditorStore((state) => state.future)
  const saveStatus = useEditorStore((state) => state.saveStatus)
  const saveError = useEditorStore((state) => state.saveError)
  const loadNode = useEditorStore((state) => state.loadNode)
  const setName = useEditorStore((state) => state.setName)
  const updateData = useEditorStore((state) => state.updateData)
  const setFormat = useEditorStore((state) => state.setFormat)
  const undo = useEditorStore((state) => state.undo)
  const redo = useEditorStore((state) => state.redo)
  const flushSave = useEditorStore((state) => state.flushSave)
  const openCreateSheet = useWorkspaceStore((state) => state.openCreateSheet)
  const listNodeVersions = useWorkspaceStore((state) => state.listNodeVersions)
  const createNodeVersion = useWorkspaceStore((state) => state.createNodeVersion)
  const restoreNodeVersion = useWorkspaceStore((state) => state.restoreNodeVersion)
  const deleteNodeVersion = useWorkspaceStore((state) => state.deleteNodeVersion)
  const defaultEditorView = useWorkspaceStore((state) => state.settings.defaultEditorView)
  const autoVersions = useWorkspaceStore((state) => state.settings.autoVersions)
  const { toast } = useToast()
  const prevSaveStatus = useRef(saveStatus)

  const [view, setView] = useState<EditorView>(defaultEditorView)
  const defaultViewRef = useRef<EditorView>(defaultEditorView)
  defaultViewRef.current = defaultEditorView
  const [sideOpen, setSideOpen] = useState(false)
  const [pendingFormat, setPendingFormat] = useState<PendingFormatChange | null>(null)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [versions, setVersions] = useState<NodeVersion[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyBusy, setHistoryBusy] = useState<string | null>(null)
  const [versionDeleteTarget, setVersionDeleteTarget] = useState<NodeVersion | null>(null)
  const [compareVersionId, setCompareVersionId] = useState<string | null>(null)
  const [versionLabel, setVersionLabel] = useState('')
  const [compareFromId, setCompareFromId] = useState<string | null>(null)
  const [compareToId, setCompareToId] = useState<string | null>(null)
  const [comparePairOpen, setComparePairOpen] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)
  const [schemaText, setSchemaText] = useState('')
  const [schemaIssues, setSchemaIssues] = useState<JsonSchemaIssue[] | null>(null)
  const [schemaError, setSchemaError] = useState<string | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const nodeId = node?.id
  const nodeName = node?.name ?? ''
  const autoVersionsRef = useRef(autoVersions)
  autoVersionsRef.current = autoVersions
  const autoSnapRef = useRef<{ id: string; signature: string } | null>(null)

  useEffect(() => {
    if (!node || node.id !== id) return
    if (!autoSnapRef.current || autoSnapRef.current.id !== node.id) {
      autoSnapRef.current = {
        id: node.id,
        signature: JSON.stringify({ name: node.name, format: node.format, data: node.data })
      }
    }
  }, [node?.id, id])

  useEffect(() => {
    return () => {
      const initial = autoSnapRef.current
      const current = useEditorStore.getState().node
      autoSnapRef.current = null
      if (
        !initial ||
        initial.id !== id ||
        !autoVersionsRef.current ||
        !current ||
        current.id !== id
      ) {
        return
      }
      const signature = JSON.stringify({
        name: current.name,
        format: current.format,
        data: current.data
      })
      if (signature === initial.signature) return
      const label = es.app.editor.history.autoLabel
      void useEditorStore
        .getState()
        .flushSave()
        .then(() => useWorkspaceStore.getState().createNodeVersion(id, label))
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    setView(defaultViewRef.current)
    setPendingFormat(null)
    setSideOpen(false)
    void loadNode(id)
    return () => {
      void flushSave()
    }
  }, [id, loadNode, flushSave])

  useEffect(() => {
    setView(defaultEditorView)
  }, [defaultEditorView])

  useEffect(() => {
    if (document.activeElement === nameInputRef.current) return
    setNameDraft(nodeName)
    setNameError(null)
  }, [nodeId, nodeName])

  const preview = useMemo(() => {
    if (!node) return null
    return serializeFormat(node.format, node.data, { nodeName: node.name })
  }, [node])

  const loadVersions = useCallback(
    async (targetId: string) => {
      setHistoryLoading(true)
      const result = await listNodeVersions(targetId)
      setHistoryLoading(false)
      setVersions(result.ok ? result.value : [])
    },
    [listNodeVersions]
  )

  const openHistory = useCallback(async () => {
    if (!node) return
    await flushSave()
    setHistoryOpen(true)
    await loadVersions(node.id)
  }, [node, flushSave, loadVersions])

  useEffect(() => {
    if (!historyOpen) return
    if (
      (!compareFromId ||
        (compareFromId !== 'current' && !versions.some((item) => item.id === compareFromId))) &&
      versions.length > 0
    ) {
      setCompareFromId(versions[0]?.id ?? null)
    }
    if (
      !compareToId ||
      (compareToId !== 'current' && !versions.some((item) => item.id === compareToId))
    ) {
      setCompareToId('current')
    }
  }, [versions, historyOpen, compareFromId, compareToId])

  const handleSaveVersion = async () => {
    if (!node || historyBusy) return
    setHistoryBusy('save')
    await flushSave()
    const result = await createNodeVersion(node.id, versionLabel.trim() || undefined)
    setHistoryBusy(null)
    if (result.ok) {
      setVersionLabel('')
      toast(editorCopy.history.saved, { tone: 'success', detail: result.value.label })
      await loadVersions(node.id)
    } else if (result.code === 'quota_exceeded') {
      toast(editorCopy.history.quotaError, { tone: 'error' })
    } else {
      toast(editorCopy.history.saveError, { tone: 'error' })
    }
  }

  const handleRestoreVersion = async (version: NodeVersion) => {
    if (!node || historyBusy) return
    setHistoryBusy(version.id)
    await flushSave()
    const result = await restoreNodeVersion(version.id)
    if (result.ok) {
      await loadNode(node.id)
      toast(editorCopy.history.restored, { tone: 'success' })
    } else if (result.code === 'quota_exceeded') {
      toast(editorCopy.history.quotaError, { tone: 'error' })
    } else {
      toast(editorCopy.history.restoreError, { tone: 'error' })
    }
    setHistoryBusy(null)
    await loadVersions(node.id)
  }

  const handleDeleteVersion = async (version: NodeVersion) => {
    if (!node || historyBusy) return
    setHistoryBusy(version.id)
    const result = await deleteNodeVersion(version.id)
    setHistoryBusy(null)
    setVersionDeleteTarget(null)
    if (result.ok) {
      toast(editorCopy.history.deleted, { tone: 'success' })
      await loadVersions(node.id)
    } else {
      toast(editorCopy.history.deleteError, { tone: 'error' })
    }
  }

  const handleGenerateSchema = () => {
    if (!node) return
    setSchemaText(JSON.stringify(inferJsonSchema(node.data), null, 2))
    setSchemaError(null)
    setSchemaIssues(null)
  }

  const handleValidateSchema = () => {
    if (!node) return
    if (schemaText.trim().length === 0) {
      setSchemaError(copy.schema.invalidJson)
      setSchemaIssues(null)
      return
    }
    let schema: unknown
    try {
      schema = JSON.parse(schemaText)
    } catch (error) {
      setSchemaError(
        `${copy.schema.invalidJson} ${error instanceof Error ? localizeMessage(error.message) : ''}`.trim()
      )
      setSchemaIssues(null)
      return
    }
    setSchemaError(null)
    setSchemaIssues(validateJsonSchema(node.data, schema).issues)
  }

  const handleApplyPaste = () => {
    if (!node) return
    if (pasteText.trim().length === 0) {
      setPasteError(editorCopy.actions.pasteInvalid)
      return
    }
    const parsed = parseFormat(node.format, pasteText)
    if (!parsed.ok) {
      setPasteError(`${editorCopy.actions.pasteInvalid} ${localizeMessage(parsed.error.message)}`)
      return
    }
    updateData(parsed.data)
    setPasteOpen(false)
    setPasteText('')
    setPasteError(null)
    setView('tree')
    toast(
      parsed.warnings.length > 0
        ? `${editorCopy.actions.pasted} (${parsed.warnings.length} avisos)`
        : editorCopy.actions.pasted,
      { tone: parsed.warnings.length > 0 ? 'warning' : 'success' }
    )
  }

  const handleExport = useCallback(() => {
    if (!node) return
    const result = buildExportFile(node)
    if (!result.ok) {
      toast(`${copy.export.error}: ${localizeMessage(result.error.message)}`, { tone: 'error' })
      return
    }
    const ok = downloadTextFile(result.value.filename, result.value.text, result.value.mediaType)
    if (!ok) {
      toast(copy.export.error, { tone: 'error' })
      return
    }
    toast(result.value.warnings.length > 0 ? copy.export.withWarnings : copy.export.done, {
      tone: result.value.warnings.length > 0 ? 'warning' : 'success'
    })
  }, [node, toast])

  useEffect(() => {
    if (saveStatus === 'error' && prevSaveStatus.current !== 'error') {
      toast(saveErrorMessage(saveError), { tone: 'error' })
    }
    prevSaveStatus.current = saveStatus
  }, [saveStatus, saveError, toast])

  useEffect(() => {
    const onExport = () => handleExport()
    const onSave = () => {
      void flushSave()
      toast(editorCopy.toasts.saved, { tone: 'success' })
    }
    window.addEventListener('nodi:export-node', onExport)
    window.addEventListener('nodi:save-node', onSave)
    return () => {
      window.removeEventListener('nodi:export-node', onExport)
      window.removeEventListener('nodi:save-node', onSave)
    }
  }, [handleExport, flushSave, toast])

  useEffect(() => {
    if (status !== 'ready') return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (!mod) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [status, undo, redo])

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="ws-page">
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </p>
      </div>
    )
  }

  if (status === 'not-found') {
    return (
      <ScreenPlaceholder
        whisper={es.app.notFound.badge}
        title={copy.notFoundTitle}
        text={copy.notFoundText}
      >
        <Link to="/app/nodos" className="ui-btn ui-btn--secondary ui-btn--md">
          <ArrowLeft size={15} aria-hidden="true" />
          {copy.back}
        </Link>
      </ScreenPlaceholder>
    )
  }

  if (status === 'error' || !node || !preview) {
    return (
      <ScreenPlaceholder
        whisper={es.app.notFound.badge}
        title={copy.loadError}
        text={loadError ?? ''}
      >
        <Button variant="secondary" onClick={() => id && void loadNode(id)}>
          {es.app.workspace.home.retry}
        </Button>
      </ScreenPlaceholder>
    )
  }

  const fields = displayFieldCount(node.data)
  const bytes = preview.ok ? utf8ByteLength(preview.text) : 0
  const errorsCount = preview.ok ? 0 : 1
  const warningsCount = preview.ok ? preview.warnings.length : 0
  const saveLabel =
    saveStatus === 'saving'
      ? copy.save.saving
      : saveStatus === 'saved'
        ? copy.save.saved
        : saveStatus === 'error'
          ? copy.save.error
          : copy.save.idle

  const requestFormatChange = (nextId: string) => {
    const next = nextId as FormatId
    if (next === node.format) return
    const result = serializeFormat(next, node.data, { nodeName: node.name })
    if (!result.ok || result.warnings.length > 0) {
      setPendingFormat({ from: node.format, to: next, result })
      return
    }
    setFormat(next)
  }

  const handleNameChange = (value: string) => {
    setNameDraft(value)
    const trimmed = value.trim()
    if (trimmed.length === 0) {
      setNameError(copy.nameRequired)
      return
    }
    if (trimmed.length > 120) {
      setNameError(copy.nameTooLong)
      return
    }
    setNameError(null)
    if (trimmed !== node.name) setName(trimmed)
  }

  const handleNameBlur = () => {
    const trimmed = nameDraft.trim()
    if (trimmed.length === 0) {
      setNameDraft(node.name)
      setNameError(null)
      return
    }
    setNameDraft(trimmed)
    setNameError(null)
    if (trimmed !== node.name) setName(trimmed)
  }

  return (
    <div className="ws-page editor-page">
      <div className="ws-editor-top">
        <Link to="/app/nodos" className="ws-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          {copy.back}
        </Link>
      </div>

      <header className="editor-header">
        <div className="editor-title-block">
          <label className="sr-only" htmlFor="editor-node-name">
            {copy.nameLabel}
          </label>
          <input
            ref={nameInputRef}
            id="editor-node-name"
            className={`editor-name-input${nameError ? ' is-invalid' : ''}`}
            aria-label={copy.nameLabel}
            placeholder={copy.namePlaceholder}
            value={nameDraft}
            onChange={(event) => handleNameChange(event.target.value)}
            onBlur={handleNameBlur}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              } else if (event.key === 'Escape') {
                event.preventDefault()
                setNameDraft(node.name)
                setNameError(null)
                event.currentTarget.blur()
              }
            }}
          />
          {nameError ? (
            <p className="editor-name-error" role="alert">
              {nameError}
            </p>
          ) : null}
          <div className="editor-header-meta">
            <span className={`editor-save editor-save--${saveStatus}`}>
              <span className="editor-save-dot" aria-hidden="true" />
              <span role="status" aria-live="polite">
                {saveLabel}
              </span>
            </span>
            <Tabs
              label={copy.formatLabel}
              items={formatTabs}
              value={node.format}
              onChange={requestFormatChange}
              className="editor-format-tabs"
            />
          </div>
        </div>

        <div className="editor-header-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Undo2 size={15} aria-hidden="true" />}
            onClick={undo}
            disabled={past.length === 0}
            aria-label={copy.actions.undoShortcut}
            title={copy.actions.undoShortcut}
          >
            {copy.actions.undo}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Redo2 size={15} aria-hidden="true" />}
            onClick={redo}
            disabled={future.length === 0}
            aria-label={copy.actions.redoShortcut}
            title={copy.actions.redoShortcut}
          >
            {copy.actions.redo}
          </Button>
          <ImportFileButton label={copy.actions.import} variant="secondary" />
          <Button
            variant="secondary"
            icon={<LayoutTemplate size={15} aria-hidden="true" />}
            onClick={() => openCreateSheet(BUILT_IN_TEMPLATES[0]?.id)}
            title={copy.templates.title}
          >
            {copy.actions.template}
          </Button>
          <Button
            variant="secondary"
            icon={<ShieldCheck size={15} aria-hidden="true" />}
            onClick={() => {
              setSchemaError(null)
              setSchemaIssues(null)
              setSchemaOpen(true)
            }}
            title={copy.actions.validateSchema}
          >
            {copy.actions.validateSchema}
          </Button>
          <Button
            variant="secondary"
            icon={<ClipboardPaste size={15} aria-hidden="true" />}
            onClick={() => {
              setPasteText('')
              setPasteError(null)
              setPasteOpen(true)
            }}
            title={copy.actions.pasteTitle}
          >
            {copy.actions.paste}
          </Button>
          <Button
            variant="secondary"
            icon={<History size={15} aria-hidden="true" />}
            onClick={() => void openHistory()}
            title={copy.actions.historyTitle}
          >
            {copy.actions.history}
          </Button>
          <Button
            variant="secondary"
            icon={<BookmarkPlus size={15} aria-hidden="true" />}
            onClick={async () => {
              await flushSave()
              setTemplateOpen(true)
            }}
            title={copy.actions.saveTemplateTitle}
          >
            {copy.actions.saveTemplate}
          </Button>
          <Button
            variant="primary"
            icon={<Download size={15} aria-hidden="true" />}
            onClick={handleExport}
            title={copy.actions.exportShortcut}
          >
            {copy.actions.export}
          </Button>
        </div>
      </header>

      {saveStatus === 'error' ? (
        <div className="ws-error-banner editor-save-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <strong>{copy.save.error}</strong>
            <p>{saveErrorMessage(saveError)}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void flushSave()}>
            {copy.actions.retrySave}
          </Button>
        </div>
      ) : null}

      <div className="editor-layout">
        <section className="editor-main" aria-label={copy.views.tree}>
          <div className="editor-view-bar">
            <Tabs
              label={copy.viewLabel}
              items={viewTabs}
              value={view}
              onChange={(next) => setView(next as EditorView)}
              className="editor-view-tabs"
            />
            <Button
              variant="ghost"
              size="sm"
              className="editor-side-toggle"
              icon={<PanelRight size={15} aria-hidden="true" />}
              onClick={() => setSideOpen(true)}
            >
              {copy.actions.sidePanel}
            </Button>
          </div>

          <div className="editor-view-body">
            {view === 'tree' ? (
              <TreeView />
            ) : view === 'table' ? (
              <TableView onSwitchToTree={() => setView('tree')} />
            ) : view === 'code' ? (
              <CodePanel onApplied={() => setView('tree')} />
            ) : (
              <GraphView />
            )}
          </div>
        </section>

        <aside className="editor-side" aria-label={copy.side.title}>
          <EditorSidePanel node={node} preview={preview} />
        </aside>
      </div>

      <footer className="editor-statusbar" aria-label={copy.status.autoSave}>
        <span className="editor-status-item">
          <strong>{fields}</strong> {copy.status.fields}
        </span>
        <span className="editor-status-item">
          <strong>{formatBytes(bytes)}</strong>
        </span>
        <span
          className={`editor-status-item${errorsCount > 0 ? ' is-error' : warningsCount > 0 ? ' is-warning' : ''}`}
        >
          {errorsCount > 0
            ? `${errorsCount} ${copy.status.errors}`
            : warningsCount > 0
              ? `${warningsCount} ${copy.status.warnings}`
              : copy.status.noProblems}
        </span>
        <span className={`editor-save editor-save--${saveStatus}`}>
          <span className="editor-save-dot" aria-hidden="true" />
          {copy.status.autoSave}: {saveLabel}
        </span>
      </footer>

      <Sheet
        open={sideOpen}
        onClose={() => setSideOpen(false)}
        title={copy.side.title}
        side="right"
      >
        <EditorSidePanel node={node} preview={preview} />
      </Sheet>

      <FormatLossDialog
        pending={pendingFormat}
        onCancel={() => setPendingFormat(null)}
        onConfirm={() => {
          if (pendingFormat) setFormat(pendingFormat.to)
          setPendingFormat(null)
        }}
      />

      <SaveTemplateDialog open={templateOpen} node={node} onClose={() => setTemplateOpen(false)} />

      <Dialog
        open={schemaOpen}
        onClose={() => setSchemaOpen(false)}
        title={copy.schema.title}
        description={copy.schema.description}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSchemaOpen(false)}>
              {es.common.close}
            </Button>
            <Button variant="secondary" onClick={handleGenerateSchema}>
              {copy.schema.generate}
            </Button>
            <Button variant="primary" onClick={handleValidateSchema}>
              {copy.schema.validate}
            </Button>
          </>
        }
      >
        <div className="ws-form">
          <textarea
            className="ui-input ws-template-textarea ed-schema-textarea"
            aria-label={copy.schema.title}
            placeholder={copy.schema.placeholder}
            value={schemaText}
            onChange={(event) => {
              setSchemaText(event.target.value)
              setSchemaError(null)
              setSchemaIssues(null)
            }}
            rows={9}
            spellCheck={false}
          />
          {schemaError ? (
            <p className="ui-field__error" role="alert">
              {schemaError}
            </p>
          ) : null}
          {schemaIssues !== null ? (
            schemaIssues.length === 0 ? (
              <p className="ed-schema-valid" role="status">
                ✓ {copy.schema.valid}
              </p>
            ) : (
              <div className="ed-schema-invalid" role="alert">
                <strong>{copy.schema.invalid}</strong>
                <ul>
                  {schemaIssues.map((issue, index) => (
                    <li key={`${index}-${formatPath(issue.path)}`}>
                      <code>{formatPath(issue.path) || copy.schema.root}</code>{' '}
                      {localizeMessage(issue.message)}
                    </li>
                  ))}
                </ul>
              </div>
            )
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        title={editorCopy.actions.pasteTitle}
        description={editorCopy.actions.pasteDescription}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPasteOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleApplyPaste}>
              {editorCopy.actions.pasteSubmit}
            </Button>
          </>
        }
      >
        <div className="ws-form">
          <textarea
            className="ui-input ws-template-textarea"
            aria-label={editorCopy.actions.pasteTitle}
            placeholder={editorCopy.actions.pastePlaceholder}
            value={pasteText}
            onChange={(event) => {
              setPasteText(event.target.value)
              setPasteError(null)
            }}
            rows={10}
            spellCheck={false}
          />
          {pasteError ? (
            <p className="ui-field__error" role="alert">
              {pasteError}
            </p>
          ) : null}
        </div>
      </Dialog>

      <Sheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={editorCopy.history.title}
        description={editorCopy.history.description}
        side="right"
      >
        <div className="ed-history">
          <div className="ed-history-save">
            <Input
              label={editorCopy.history.labelField}
              placeholder={editorCopy.history.labelPlaceholder}
              value={versionLabel}
              maxLength={80}
              onChange={(event) => setVersionLabel(event.target.value)}
            />
            <Button
              variant="secondary"
              icon={<History size={15} aria-hidden="true" />}
              loading={historyBusy === 'save'}
              disabled={historyBusy !== null}
              onClick={() => void handleSaveVersion()}
            >
              {editorCopy.history.save}
            </Button>
          </div>
          {historyLoading ? (
            <p className="ws-muted" aria-live="polite">
              {editorCopy.loading}
            </p>
          ) : versions.length === 0 ? (
            <EmptyState title={editorCopy.history.emptyTitle} text={editorCopy.history.emptyText} />
          ) : (
            <>
              <div className="ed-history-pair">
                <h3>{editorCopy.history.comparePairTitle}</h3>
                <div className="ed-history-pair-grid">
                  <Select
                    label={editorCopy.history.compareFrom}
                    value={compareFromId ?? 'current'}
                    options={[
                      { value: 'current', label: editorCopy.history.compareCurrent },
                      ...versions.map((version) => ({
                        value: version.id,
                        label: `${version.label ? `${version.label} · ` : ''}${formatDateTime(version.createdAt)}`
                      }))
                    ]}
                    onChange={(event) => setCompareFromId(event.target.value)}
                  />
                  <Select
                    label={editorCopy.history.compareTo}
                    value={compareToId ?? 'current'}
                    options={[
                      { value: 'current', label: editorCopy.history.compareCurrent },
                      ...versions.map((version) => ({
                        value: version.id,
                        label: `${version.label ? `${version.label} · ` : ''}${formatDateTime(version.createdAt)}`
                      }))
                    ]}
                    onChange={(event) => setCompareToId(event.target.value)}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setComparePairOpen((open) => !open)}
                >
                  {comparePairOpen
                    ? editorCopy.history.compareHide
                    : editorCopy.history.compareAction}
                </Button>
                {comparePairOpen
                  ? (() => {
                      const fromVersion = versions.find((item) => item.id === compareFromId)
                      const toVersion = versions.find((item) => item.id === compareToId)
                      const before = compareFromId === 'current' ? node.data : fromVersion?.data
                      const after = compareToId === 'current' ? node.data : toVersion?.data
                      if (before === undefined || after === undefined) return null
                      return (
                        <div className="ed-history-diff">
                          <strong>{editorCopy.history.comparePairDiff}</strong>
                          <VersionDiff before={before} after={after} />
                        </div>
                      )
                    })()
                  : null}
              </div>
              <ul className="ed-history-list">
                {versions.map((version) => (
                  <li key={version.id} className="ed-history-item">
                    <div className="ed-history-info">
                      <strong>{version.label || version.name}</strong>
                      <span className="ed-history-meta">
                        {version.label ? <span>{version.name} · </span> : null}
                        <span className="ws-format-pill" data-format={version.format}>
                          <span className="ws-format-dot" aria-hidden="true" />
                          {es.common.formats[version.format]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={version.createdAt}>
                          {formatDateTime(version.createdAt)}
                        </time>
                      </span>
                    </div>
                    <div className="ed-history-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCompareVersionId((current) =>
                            current === version.id ? null : version.id
                          )
                        }
                      >
                        {compareVersionId === version.id
                          ? editorCopy.history.hideCompare
                          : editorCopy.history.compare}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={historyBusy === version.id}
                        disabled={historyBusy !== null}
                        onClick={() => void handleRestoreVersion(version)}
                      >
                        {editorCopy.history.restore}
                      </Button>
                      <IconButton
                        label={editorCopy.history.delete}
                        size="sm"
                        variant="danger"
                        disabled={historyBusy !== null}
                        onClick={() => setVersionDeleteTarget(version)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </IconButton>
                    </div>
                    {compareVersionId === version.id ? (
                      <div className="ed-history-diff">
                        <strong>{editorCopy.history.diffTitle}</strong>
                        <VersionDiff before={version.data} after={node.data} />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Sheet>

      <ConfirmDialog
        open={Boolean(versionDeleteTarget)}
        title={editorCopy.history.deleteTitle}
        text={editorCopy.history.deleteText}
        confirmLabel={editorCopy.history.deleteConfirm}
        cancelLabel={editorCopy.history.deleteCancel}
        loading={historyBusy !== null}
        onConfirm={() => {
          if (versionDeleteTarget) void handleDeleteVersion(versionDeleteTarget)
        }}
        onCancel={() => setVersionDeleteTarget(null)}
      />
    </div>
  )
}
