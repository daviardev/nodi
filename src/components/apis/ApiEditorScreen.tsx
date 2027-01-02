import apisCss from '@/styles/apis.css?url'
import { ensureStylesheet } from '@/lib/ensure-stylesheet'

ensureStylesheet(apisCss)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  ArrowLeft,
  Copy,
  Download,
  Globe,
  Play,
  Plus,
  Save,
  Send,
  Server,
  Trash2
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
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
import {
  API_METHODS,
  apiSlugSchema,
  buildOpenApiDocument,
  buildPostmanCollection,
  createApiExportBundle,
  type ApiEndpoint,
  type ApiMethod,
  type EndpointRequestData
} from '@/domain/api'
import type { FlowStep, RunResult } from '@/domain/flows/types'
import { validateFlow } from '@/domain/flows/validate'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { buildStandaloneServer } from '@/lib/standalone'
import { downloadTextFile, getLocalAdapter } from '@/storage'
import { useApisStore } from '@/stores/apis'
import { useWorkspaceStore } from '@/stores/workspace'
import { RunnerReportDialog } from '@/components/runner/RunnerReportDialog'
import { EndpointInputTab } from './EndpointInputTab'
import { EndpointResponseTab } from './EndpointResponseTab'
import { EndpointTestTab } from './EndpointTestTab'
import { FlowEditor } from './FlowEditor'

const copy = es.app.apis
const editorCopy = copy.editor

function cloneEndpoint(endpoint: ApiEndpoint): ApiEndpoint {
  return JSON.parse(JSON.stringify(endpoint)) as ApiEndpoint
}

function errorMessage(code: string, fallback?: string): string {
  const known = editorCopy.errors[code as keyof typeof editorCopy.errors]
  if (known) return known
  return fallback && fallback.length > 0 ? localizeMessage(fallback) : editorCopy.errors.unknown
}

function MethodBadge({ method }: { method: string }) {
  return <Badge className={`ap-method ap-method--${method.toLowerCase()}`}>{method}</Badge>
}

export function ApiEditorScreen() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { toast } = useToast()
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)

  const currentStatus = useApisStore((state) => state.currentStatus)
  const currentApi = useApisStore((state) => state.currentApi)
  const nodes = useApisStore((state) => state.nodes)
  const loadApi = useApisStore((state) => state.loadApi)
  const updateApi = useApisStore((state) => state.updateApi)
  const createEndpoint = useApisStore((state) => state.createEndpoint)
  const updateEndpoint = useApisStore((state) => state.updateEndpoint)
  const deleteEndpoint = useApisStore((state) => state.deleteEndpoint)
  const duplicateEndpoint = useApisStore((state) => state.duplicateEndpoint)
  const testEndpoint = useApisStore((state) => state.testEndpoint)
  const runnerRunning = useApisStore((state) => state.runnerRunning)
  const runnerReport = useApisStore((state) => state.runnerReport)
  const runApiEndpoints = useApisStore((state) => state.runApiEndpoints)
  const clearRunnerReport = useApisStore((state) => state.clearRunnerReport)

  const [apiName, setApiName] = useState('')
  const [apiSlug, setApiSlug] = useState('')
  const [draft, setDraft] = useState<ApiEndpoint | null>(null)
  const [dirty, setDirty] = useState(false)
  const [activeTab, setActiveTab] = useState('flow')
  const [flowDraftInvalid, setFlowDraftInvalid] = useState(false)
  const [responseDraftInvalid, setResponseDraftInvalid] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)

  const [endpointSheetOpen, setEndpointSheetOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newMethod, setNewMethod] = useState<ApiMethod>('GET')
  const [newPath, setNewPath] = useState('/')
  const [newError, setNewError] = useState<string | null>(null)
  const [creatingEndpoint, setCreatingEndpoint] = useState(false)
  const [deleteEndpointTarget, setDeleteEndpointTarget] = useState<ApiEndpoint | null>(null)
  const [deletingEndpoint, setDeletingEndpoint] = useState(false)

  const lastLoadedId = useRef<string | null>(null)

  useEffect(() => {
    if (id) void loadApi(id)
    lastLoadedId.current = null
    setDraft(null)
    setDirty(false)
  }, [id, loadApi])

  useEffect(() => {
    if (!currentApi) return
    setApiName(currentApi.name)
    setApiSlug(currentApi.slug)
  }, [currentApi?.id])

  const endpointParam = searchParams.get('endpoint')
  const selectedEndpoint = useMemo(() => {
    if (!currentApi) return null
    if (endpointParam) {
      const found = currentApi.endpoints.find((endpoint) => endpoint.id === endpointParam)
      if (found) return found
    }
    return currentApi.endpoints[0] ?? null
  }, [currentApi, endpointParam])
  const selectedId = selectedEndpoint?.id ?? null

  useEffect(() => {
    if (!selectedId || !currentApi) return
    if (lastLoadedId.current === selectedId && draft?.id === selectedId) return
    const endpoint = currentApi.endpoints.find((item) => item.id === selectedId)
    if (!endpoint) return
    lastLoadedId.current = selectedId
    setDraft(cloneEndpoint(endpoint))
    setDirty(false)
    setFlowDraftInvalid(false)
    setResponseDraftInvalid(false)
  }, [selectedId, currentApi, draft?.id])

  const updateDraft = useCallback((patch: Partial<ApiEndpoint>) => {
    setDraft((prev) => {
      if (!prev) return prev
      return { ...prev, ...patch }
    })
    setDirty(true)
  }, [])

  const selectEndpoint = (endpointId: string) => {
    setSearchParams({ endpoint: endpointId })
  }

  const handleApiBlur = async () => {
    if (!currentApi) return
    const name = apiName.trim()
    const slug = apiSlug.trim()
    if (name === currentApi.name && slug === currentApi.slug) return
    if (name.length === 0) {
      setApiName(currentApi.name)
      toast(copy.newApiSheet.nameRequired, { tone: 'error' })
      return
    }
    const parsed = apiSlugSchema.safeParse(slug)
    if (!parsed.success) {
      setApiSlug(currentApi.slug)
      toast(copy.newApiSheet.slugInvalid, { tone: 'error' })
      return
    }
    const result = await updateApi(currentApi.id, { name, slug: parsed.data })
    if (result.ok) {
      setApiName(result.value.name)
      setApiSlug(result.value.slug)
      toast(editorCopy.saved, { tone: 'success' })
    } else {
      setApiName(currentApi.name)
      setApiSlug(currentApi.slug)
      toast(errorMessage(result.code, result.message), { tone: 'error' })
    }
  }

  const handleSave = useCallback(async () => {
    if (!draft || saving) return
    if (draft.name.trim().length === 0) {
      toast(copy.endpointSheet.nameRequired, { tone: 'error' })
      return
    }
    if (flowDraftInvalid || responseDraftInvalid) {
      toast(editorCopy.flowInvalid, { tone: 'error' })
      return
    }
    const validation = validateFlow(draft.steps)
    if (!validation.ok) {
      toast(`${editorCopy.flowInvalid}: ${validation.issues[0]?.message ?? ''}`.trim(), {
        tone: 'error'
      })
      return
    }
    setSaving(true)
    const result = await updateEndpoint(draft.id, {
      name: draft.name,
      method: draft.method,
      path: draft.path,
      input: draft.input,
      steps: draft.steps,
      response: draft.response,
      tests: draft.tests
    })
    setSaving(false)
    if (result.ok) {
      lastLoadedId.current = result.value.id
      setDraft(cloneEndpoint(result.value))
      setDirty(false)
      toast(editorCopy.saved, { tone: 'success' })
      return
    }
    toast(errorMessage(result.code, result.message), { tone: 'error' })
  }, [draft, saving, flowDraftInvalid, responseDraftInvalid, updateEndpoint, toast])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (!mod || event.key.toLowerCase() !== 's') return
      if (document.querySelector('.app-palette')) return
      if (document.querySelector('dialog[open]')) return
      event.preventDefault()
      void handleSave()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSave])

  const openEndpointSheet = () => {
    setNewName('')
    setNewMethod('GET')
    setNewPath('/')
    setNewError(null)
    setEndpointSheetOpen(true)
  }

  const handleCreateEndpoint = async () => {
    if (!id) return
    if (newName.trim().length === 0) {
      setNewError(copy.endpointSheet.nameRequired)
      return
    }
    const path = newPath.trim()
    if (!path.startsWith('/') || /\s/.test(path)) {
      setNewError(copy.endpointSheet.pathInvalid)
      return
    }
    setNewError(null)
    setCreatingEndpoint(true)
    const result = await createEndpoint(id, {
      name: newName.trim(),
      method: newMethod,
      path
    })
    setCreatingEndpoint(false)
    if (result.ok) {
      setEndpointSheetOpen(false)
      lastLoadedId.current = result.value.id
      setDraft(cloneEndpoint(result.value))
      setDirty(false)
      setSearchParams({ endpoint: result.value.id })
      toast(editorCopy.endpointCreated, { tone: 'success' })
      return
    }
    setNewError(errorMessage(result.code, result.message))
  }

  const handleDuplicateEndpoint = async (endpointId: string) => {
    if (!id) return
    const result = await duplicateEndpoint(id, endpointId)
    if (result.ok) {
      lastLoadedId.current = result.value.id
      setDraft(cloneEndpoint(result.value))
      setDirty(false)
      setSearchParams({ endpoint: result.value.id })
      toast(editorCopy.endpointDuplicated, { tone: 'success' })
    } else {
      toast(errorMessage(result.code, result.message), { tone: 'error' })
    }
  }

  const handleDeleteEndpoint = async () => {
    if (!deleteEndpointTarget) return
    setDeletingEndpoint(true)
    const result = await deleteEndpoint(deleteEndpointTarget.id)
    setDeletingEndpoint(false)
    setDeleteEndpointTarget(null)
    if (result.ok) {
      if (deleteEndpointTarget.id === selectedId) {
        lastLoadedId.current = null
        setSearchParams({})
      }
      toast(editorCopy.endpointDeleted, { tone: 'success' })
    } else {
      toast(errorMessage(result.code, result.message), { tone: 'error' })
    }
  }

  const handleRun = async (request: EndpointRequestData): Promise<RunResult> => {
    if (!draft) throw new Error(editorCopy.endpointNotFound)
    return testEndpoint(draft, request)
  }

  const handleExportBundle = () => {
    if (!currentApi) return
    try {
      const bundle = createApiExportBundle(currentApi, currentApi.endpoints)
      const ok = downloadTextFile(
        `${currentApi.slug}.nodi-api.json`,
        JSON.stringify(bundle, null, 2),
        'application/json'
      )
      toast(ok ? copy.exported : copy.exportError, { tone: ok ? 'success' : 'error' })
    } catch {
      toast(copy.exportError, { tone: 'error' })
    }
  }

  const handleExportOpenApi = () => {
    if (!currentApi) return
    try {
      const doc = buildOpenApiDocument(currentApi, currentApi.endpoints)
      const ok = downloadTextFile(
        `${currentApi.slug}.openapi.json`,
        JSON.stringify(doc, null, 2),
        'application/json'
      )
      toast(ok ? copy.exportedOpenApi : copy.exportError, {
        tone: ok ? 'success' : 'error'
      })
    } catch {
      toast(copy.exportError, { tone: 'error' })
    }
  }

  const handleExportPostman = () => {
    if (!currentApi) return
    try {
      const collection = buildPostmanCollection(currentApi, currentApi.endpoints)
      const ok = downloadTextFile(
        `${currentApi.slug}.postman_collection.json`,
        JSON.stringify(collection, null, 2),
        'application/json'
      )
      toast(ok ? copy.exportedPostman : copy.exportError, { tone: ok ? 'success' : 'error' })
    } catch {
      toast(copy.exportError, { tone: 'error' })
    }
  }

  const handleExportServer = async () => {
    if (!currentApi) return
    try {
      const adapter = getLocalAdapter()
      const nodeIds = new Set<string>()
      const visit = (steps: FlowStep[] | undefined) => {
        if (!steps) return
        for (const step of steps) {
          const nodeId = step.config.nodeId
          if (typeof nodeId === 'string' && nodeId.length > 0) nodeIds.add(nodeId)
          if (step.type === 'condition') {
            visit(step.config.then as FlowStep[] | undefined)
            visit(step.config.else as FlowStep[] | undefined)
          }
          if (step.type === 'loop') visit(step.config.steps as FlowStep[] | undefined)
        }
      }
      for (const endpoint of currentApi.endpoints) visit(endpoint.steps)
      const nodes = []
      for (const nodeId of nodeIds) {
        const node = await adapter.getNode(nodeId)
        if (node) nodes.push({ id: node.id, name: node.name, data: node.data })
      }
      const text = buildStandaloneServer({
        api: {
          name: currentApi.name,
          slug: currentApi.slug,
          description: currentApi.description
        },
        endpoints: currentApi.endpoints,
        nodes
      })
      const filename = `${currentApi.slug}-server.mjs`
      const ok = downloadTextFile(filename, text, 'text/javascript')
      toast(ok ? copy.exportedServer : copy.exportError, {
        tone: ok ? 'success' : 'error',
        detail: filename
      })
    } catch {
      toast(copy.exportError, { tone: 'error' })
    }
  }

  const handlePublishClick = () => setPublishOpen(true)

  const handleTestInPlayground = () => {
    if (!id || !selectedEndpoint) return
    navigate(`/app/playground?api=${id}&endpoint=${selectedEndpoint.id}`)
  }

  const handleConnectGithub = () => {
    setPublishOpen(false)
    openAuthNotice()
  }

  if (currentStatus === 'idle' || currentStatus === 'loading') {
    return (
      <div className="ws-page ap-page">
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {editorCopy.loading}
        </p>
      </div>
    )
  }

  if (currentStatus === 'not_found' || !currentApi) {
    return (
      <div className="ws-page ap-page">
        <EmptyState
          title={copy.notFoundTitle}
          text={copy.notFoundText}
          action={
            <Link className="ui-btn ui-btn--secondary ui-btn--md" to="/app/apis">
              {copy.back}
            </Link>
          }
        />
      </div>
    )
  }

  if (currentStatus === 'error') {
    return (
      <div className="ws-page ap-page">
        <EmptyState
          title={copy.loadError}
          action={
            <Button variant="secondary" onClick={() => id && void loadApi(id)}>
              {copy.retry}
            </Button>
          }
        />
      </div>
    )
  }

  const tabItems = [
    { id: 'input', label: editorCopy.tabs.input },
    { id: 'flow', label: editorCopy.tabs.flow },
    { id: 'response', label: editorCopy.tabs.response },
    { id: 'test', label: editorCopy.tabs.test }
  ]

  return (
    <div className="ws-page ap-page ap-editor-page">
      <header className="ap-editor-head">
        <Link className="ap-back" to="/app/apis">
          <ArrowLeft size={15} aria-hidden="true" />
          {copy.back}
        </Link>
        <div className="ap-editor-title">
          <div className="ap-editor-fields">
            <input
              className="ap-title-input"
              aria-label={editorCopy.nameLabel}
              value={apiName}
              onChange={(event) => setApiName(event.target.value)}
              onBlur={() => void handleApiBlur()}
            />
            <div className="ap-slug-field">
              <span>/api/d/</span>
              <input
                aria-label={editorCopy.slugLabel}
                value={apiSlug}
                onChange={(event) => setApiSlug(event.target.value)}
                onBlur={() => void handleApiBlur()}
              />
            </div>
          </div>
          <div className="ap-editor-meta">
            <Badge tone="neutral">{copy.draft}</Badge>
            <span className="ap-url-note">
              {editorCopy.urlPreview}: <code>/api/d/{currentApi.slug}</code>
            </span>
          </div>
        </div>
        <div className="ap-editor-head-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Download size={14} aria-hidden="true" />}
            onClick={handleExportBundle}
          >
            {copy.exportApi}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Download size={14} aria-hidden="true" />}
            onClick={handleExportOpenApi}
          >
            {copy.exportOpenApi}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Download size={14} aria-hidden="true" />}
            onClick={handleExportPostman}
          >
            {copy.exportPostman}
          </Button>
          <Button
            variant="secondary"
            icon={<Server size={15} aria-hidden="true" />}
            onClick={() => void handleExportServer()}
          >
            {copy.exportServer}
          </Button>
          <Button
            variant="secondary"
            icon={<Send size={15} aria-hidden="true" />}
            disabled={!selectedEndpoint}
            onClick={handleTestInPlayground}
          >
            {editorCopy.testInPlayground}
          </Button>
          <Button
            variant="secondary"
            icon={<Globe size={15} aria-hidden="true" />}
            onClick={handlePublishClick}
          >
            {editorCopy.publish}
          </Button>
        </div>
      </header>

      <div className="ap-editor-layout">
        <aside className="ap-sidebar" aria-label={editorCopy.endpointsLabel}>
          <div className="ap-sidebar-head">
            <h2>{editorCopy.endpointsLabel}</h2>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} aria-hidden="true" />}
              onClick={openEndpointSheet}
            >
              {editorCopy.addEndpoint}
            </Button>
          </div>

          {currentApi.endpoints.length === 0 ? (
            <p className="ap-sidebar-empty">{editorCopy.emptyEndpointsText}</p>
          ) : (
            <ul className="ap-endpoint-list">
              {currentApi.endpoints.map((endpoint) => (
                <li key={endpoint.id}>
                  <div
                    className={
                      endpoint.id === selectedId ? 'ap-endpoint-item is-active' : 'ap-endpoint-item'
                    }
                  >
                    <button
                      type="button"
                      className="ap-endpoint-select"
                      onClick={() => selectEndpoint(endpoint.id)}
                      aria-current={endpoint.id === selectedId ? 'true' : undefined}
                    >
                      <MethodBadge method={endpoint.method} />
                      <span className="ap-endpoint-name">{endpoint.name}</span>
                      <code className="ap-endpoint-path">{endpoint.path}</code>
                    </button>
                    <div className="ap-endpoint-actions">
                      <IconButton
                        label={copy.duplicate}
                        size="sm"
                        onClick={() => void handleDuplicateEndpoint(endpoint.id)}
                      >
                        <Copy size={13} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={copy.delete}
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteEndpointTarget(endpoint)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className="ap-editor-main">
          {!draft ? (
            <EmptyState
              className="ws-card"
              title={editorCopy.emptyEndpointsTitle}
              text={editorCopy.endpointNotFound}
            />
          ) : (
            <>
              <div className="ap-endpoint-head">
                <Select
                  aria-label={copy.endpointSheet.methodLabel}
                  fieldClassName="ap-endpoint-field ap-endpoint-field--method"
                  className="ap-method-select"
                  value={draft.method}
                  options={API_METHODS.map((method) => ({ value: method, label: method }))}
                  onChange={(event) => updateDraft({ method: event.target.value as ApiMethod })}
                />
                <Input
                  aria-label={copy.endpointSheet.nameLabel}
                  fieldClassName="ap-endpoint-field ap-endpoint-field--name"
                  value={draft.name}
                  onChange={(event) => updateDraft({ name: event.target.value })}
                />
                <Input
                  aria-label={copy.endpointSheet.pathLabel}
                  fieldClassName="ap-endpoint-field ap-endpoint-field--path"
                  className="ap-endpoint-path-input"
                  value={draft.path}
                  onChange={(event) => updateDraft({ path: event.target.value })}
                />
                <div className="ap-save-area">
                  <span className="ap-save-state">
                    {dirty ? editorCopy.unsaved : editorCopy.saved}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Play size={14} aria-hidden="true" />}
                    disabled={!id || dirty || runnerRunning}
                    onClick={() => {
                      if (id) void runApiEndpoints(id)
                    }}
                  >
                    {runnerRunning ? es.app.runner.running : es.app.runner.runApi}
                  </Button>
                  <Button
                    variant="primary"
                    loading={saving}
                    icon={<Save size={15} aria-hidden="true" />}
                    disabled={!dirty}
                    onClick={() => void handleSave()}
                  >
                    {saving ? editorCopy.saving : editorCopy.save}
                  </Button>
                </div>
              </div>

              <Tabs label={copy.title} items={tabItems} value={activeTab} onChange={setActiveTab} />

              <div className="ap-tab-body">
                {activeTab === 'input' ? (
                  <EndpointInputTab
                    input={draft.input}
                    onChange={(input) => updateDraft({ input })}
                  />
                ) : null}

                {activeTab === 'flow' ? (
                  <FlowEditor
                    key={draft.id}
                    steps={draft.steps}
                    nodes={nodes}
                    onChange={(steps) => updateDraft({ steps })}
                    onDraftInvalidChange={setFlowDraftInvalid}
                  />
                ) : null}

                {activeTab === 'response' ? (
                  <EndpointResponseTab
                    key={draft.id}
                    response={draft.response}
                    onChange={(response) => updateDraft({ response })}
                    onDraftInvalidChange={setResponseDraftInvalid}
                  />
                ) : null}

                {activeTab === 'test' ? (
                  <EndpointTestTab
                    key={draft.id}
                    endpoint={draft}
                    onRun={handleRun}
                    onTestsChange={(tests) => updateDraft({ tests })}
                  />
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      <Sheet
        open={endpointSheetOpen}
        onClose={() => setEndpointSheetOpen(false)}
        title={copy.endpointSheet.title}
        description={copy.endpointSheet.description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEndpointSheetOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={creatingEndpoint}
              onClick={() => void handleCreateEndpoint()}
            >
              {creatingEndpoint ? copy.endpointSheet.creating : copy.endpointSheet.submit}
            </Button>
          </>
        }
      >
        <form
          className="ap-form"
          onSubmit={(event) => {
            event.preventDefault()
            void handleCreateEndpoint()
          }}
        >
          <Input
            label={copy.endpointSheet.nameLabel}
            placeholder={copy.endpointSheet.namePlaceholder}
            value={newName}
            autoFocus
            onChange={(event) => setNewName(event.target.value)}
          />
          <Select
            label={copy.endpointSheet.methodLabel}
            value={newMethod}
            options={API_METHODS.map((method) => ({ value: method, label: method }))}
            onChange={(event) => setNewMethod(event.target.value as ApiMethod)}
          />
          <Input
            label={copy.endpointSheet.pathLabel}
            hint={copy.endpointSheet.pathHint}
            value={newPath}
            onChange={(event) => setNewPath(event.target.value)}
          />
          {newError ? (
            <p className="ap-form-error" role="alert">
              {newError}
            </p>
          ) : null}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteEndpointTarget)}
        title={editorCopy.deleteEndpointTitle}
        text={
          deleteEndpointTarget
            ? `«${deleteEndpointTarget.name}» — ${editorCopy.deleteEndpointText}`
            : editorCopy.deleteEndpointText
        }
        confirmLabel={copy.delete}
        cancelLabel={es.common.cancel}
        loading={deletingEndpoint}
        onConfirm={() => void handleDeleteEndpoint()}
        onCancel={() => setDeleteEndpointTarget(null)}
      />

      <Dialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={editorCopy.publishGuestTitle}
        description={editorCopy.publishGuestText}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPublishOpen(false)}>
              {editorCopy.publishGuestLater}
            </Button>
            <Button variant="primary" onClick={handleConnectGithub}>
              {editorCopy.publishGuestCta}
            </Button>
          </>
        }
      />

      <RunnerReportDialog
        report={runnerReport}
        running={runnerRunning}
        onClose={clearRunnerReport}
      />

      {selectedEndpoint && draft ? (
        <span className="ap-sr-only" aria-live="polite">
          {selectedEndpoint.method} {selectedEndpoint.path}
        </span>
      ) : null}
    </div>
  )
}
