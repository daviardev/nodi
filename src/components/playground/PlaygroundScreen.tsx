import playgroundCss from '@/styles/playground.css?url'
import { ensureStylesheet } from '@/lib/ensure-stylesheet'

ensureStylesheet(playgroundCss)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import {
  Code2,
  Database,
  ListChecks,
  Save,
  Send,
  SlidersHorizontal,
  Square,
  Terminal
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import {
  HTTP_METHODS,
  buildCurlSnippet,
  buildFetchSnippet,
  buildJsSnippet,
  buildVariables,
  parseCurlCommand,
  type RequestMethod
} from '@/domain/request'
import { es } from '@/i18n/app-es'
import { prepareRequest } from '@/runtime/request-runner'
import { usePlaygroundStore } from '@/stores/playground'
import { PlaygroundSidebar } from './PlaygroundSidebar'
import { RequestConfig } from './RequestConfig'
import { RequestTestsDialog } from './RequestTestsDialog'
import { ResponsePanel } from './ResponsePanel'
import { RunnerReportDialog } from '@/components/runner/RunnerReportDialog'
import { VariablesSheet } from './VariablesSheet'

const copy = es.app.playground

export function PlaygroundScreen() {
  const status = usePlaygroundStore((state) => state.status)
  const loadError = usePlaygroundStore((state) => state.loadError)
  const current = usePlaygroundStore((state) => state.current)
  const savedRequests = usePlaygroundStore((state) => state.savedRequests)
  const mockEnabled = usePlaygroundStore((state) => state.mockEnabled)
  const setMockEnabled = usePlaygroundStore((state) => state.setMockEnabled)
  const dirty = usePlaygroundStore((state) => state.dirty)
  const sending = usePlaygroundStore((state) => state.sending)
  const response = usePlaygroundStore((state) => state.response)
  const responseError = usePlaygroundStore((state) => state.responseError)
  const environments = usePlaygroundStore((state) => state.environments)
  const activeEnvironmentId = usePlaygroundStore((state) => state.activeEnvironmentId)
  const sessionVariables = usePlaygroundStore((state) => state.sessionVariables)
  const init = usePlaygroundStore((state) => state.init)
  const updateCurrent = usePlaygroundStore((state) => state.updateCurrent)
  const setActiveEnvironment = usePlaygroundStore((state) => state.setActiveEnvironment)
  const saveCurrent = usePlaygroundStore((state) => state.saveCurrent)
  const send = usePlaygroundStore((state) => state.send)
  const cancel = usePlaygroundStore((state) => state.cancel)
  const refreshLocalApis = usePlaygroundStore((state) => state.refreshLocalApis)
  const useLocalEndpoint = usePlaygroundStore((state) => state.useLocalEndpoint)
  const runnerRunning = usePlaygroundStore((state) => state.runnerRunning)
  const runnerReport = usePlaygroundStore((state) => state.runnerReport)
  const clearRunnerReport = usePlaygroundStore((state) => state.clearRunnerReport)
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedQuery = useRef(false)
  const { toast } = useToast()

  const prevSending = useRef(false)
  const [saving, setSaving] = useState(false)
  const [variablesOpen, setVariablesOpen] = useState(false)
  const [snippetsOpen, setSnippetsOpen] = useState(false)
  const [snippetLang, setSnippetLang] = useState<'curl' | 'fetch' | 'js'>('curl')
  const [importOpen, setImportOpen] = useState(false)
  const [curlText, setCurlText] = useState('')
  const [curlError, setCurlError] = useState<string | null>(null)
  const [testsOpen, setTestsOpen] = useState(false)
  const prevRunnerRunning = useRef(false)

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (prevSending.current && !sending) {
      if (response) {
        toast(`${copy.response.completed} · ${response.status}`, {
          tone: response.responseOk ? 'success' : 'warning',
          detail: `${response.status} ${response.statusText} · ${response.durationMs} ms · ${response.method} ${response.url}`
        })
      } else if (responseError) {
        toast(
          responseError.kind === 'aborted'
            ? copy.response.abortedTitle
            : copy.response.networkTitle,
          {
            tone: responseError.kind === 'aborted' ? 'warning' : 'error',
            detail: responseError.message
          }
        )
      }
    }
    prevSending.current = sending
  }, [sending, response, responseError, toast])

  useEffect(() => {
    if (prevRunnerRunning.current && !runnerRunning && runnerReport) {
      const summary = es.app.runner.reportSummary
        .replace('{passed}', String(runnerReport.passed))
        .replace('{total}', String(runnerReport.total))
      toast(summary, {
        tone: runnerReport.failed === 0 ? 'success' : 'warning',
        detail: runnerReport.scope
      })
    }
    prevRunnerRunning.current = runnerRunning
  }, [runnerRunning, runnerReport, toast])

  useEffect(() => {
    void refreshLocalApis()
  }, [refreshLocalApis])

  useEffect(() => {
    if (status !== 'ready' || appliedQuery.current) return
    const apiId = searchParams.get('api')
    const endpointId = searchParams.get('endpoint')
    if (!apiId || !endpointId) return
    appliedQuery.current = true
    void useLocalEndpoint(apiId, endpointId).finally(() => {
      setSearchParams({}, { replace: true })
    })
  }, [status, searchParams, useLocalEndpoint, setSearchParams])

  const handleSave = useCallback(async () => {
    if (saving) return
    if (current.name.trim().length === 0) {
      toast(copy.nameRequired, { tone: 'error' })
      return
    }
    setSaving(true)
    const result = await saveCurrent()
    setSaving(false)
    if (result.ok) {
      toast(copy.savingToast, { tone: 'success' })
      return
    }
    if (result.code === 'invalid_input') toast(copy.nameRequired, { tone: 'error' })
    else if (result.code === 'quota_exceeded') {
      toast(es.app.workspace.create.quotaError, { tone: 'error' })
    } else toast(copy.saveError, { tone: 'error' })
  }, [current.name, saveCurrent, saving, toast])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (!mod) return
      if (document.querySelector('.app-palette')) return
      if (document.querySelector('dialog[open]')) return
      const key = event.key.toLowerCase()
      if (key === 'enter') {
        event.preventDefault()
        void send()
      } else if (key === 's') {
        event.preventDefault()
        void handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSave, send])

  const snippet = useMemo(() => {
    if (!snippetsOpen) return { ok: false as const }
    const sessionMap: Record<string, string> = {}
    for (const row of sessionVariables) {
      if (!row.enabled) continue
      const key = row.key.trim()
      if (key.length > 0) sessionMap[key] = row.value
    }
    const active =
      environments.find((environment) => environment.id === activeEnvironmentId) ?? null
    const prepared = prepareRequest(current, buildVariables(active, sessionMap))
    if (!prepared.ok) return { ok: false as const }
    const request = {
      method: prepared.value.method,
      url: prepared.value.url,
      headers: prepared.value.headers,
      body: prepared.value.body
    }
    return {
      ok: true as const,
      text:
        snippetLang === 'curl'
          ? buildCurlSnippet(request)
          : snippetLang === 'fetch'
            ? buildFetchSnippet(request)
            : buildJsSnippet(request)
    }
  }, [snippetsOpen, current, environments, activeEnvironmentId, sessionVariables, snippetLang])

  const handleCopySnippet = async () => {
    if (!snippet.ok) return
    try {
      await navigator.clipboard.writeText(snippet.text)
      toast(copy.snippetsCopied, { tone: 'success' })
    } catch {
      toast(copy.snippetsError, { tone: 'error' })
    }
  }

  const handleImportCurl = () => {
    const parsed = parseCurlCommand(curlText)
    if (!parsed.ok) {
      setCurlError(`${copy.importCurlError} ${parsed.error}`)
      return
    }
    updateCurrent({
      method: parsed.value.method,
      url: parsed.value.url,
      params: [],
      headers: parsed.value.headers,
      body: parsed.value.body,
      auth: parsed.value.auth,
      name: parsed.value.name
    })
    setImportOpen(false)
    setCurlText('')
    setCurlError(null)
    toast(copy.importCurlDone, { tone: 'success' })
  }

  const variableNames = useMemo(() => {
    const names = new Set<string>()
    const active = environments.find((environment) => environment.id === activeEnvironmentId)
    for (const variable of active?.variables ?? []) {
      if (variable.enabled && variable.key.trim().length > 0) names.add(variable.key.trim())
    }
    for (const variable of sessionVariables) {
      if (variable.enabled && variable.key.trim().length > 0) names.add(variable.key.trim())
    }
    return Array.from(names)
  }, [environments, activeEnvironmentId, sessionVariables])

  const folderNames = useMemo(
    () =>
      Array.from(
        new Set(
          savedRequests
            .map((request) => request.folder?.trim() ?? '')
            .filter((folder) => folder.length > 0)
        )
      ),
    [savedRequests]
  )

  const environmentOptions = [
    { value: '', label: copy.envNone },
    ...environments.map((environment) => ({ value: environment.id, label: environment.name }))
  ]

  const saveLabel = dirty ? copy.unsaved : current.id ? copy.savedStatus : ''

  return (
    <div className="ws-page pg-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{copy.title}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
      </header>

      {status === 'idle' || status === 'loading' ? (
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {es.app.screens.playground.whisper}…
        </p>
      ) : status === 'error' ? (
        <EmptyState
          title={loadError ?? es.app.workspace.home.loadError}
          action={
            <Button variant="secondary" onClick={() => void init()}>
              {es.app.workspace.home.retry}
            </Button>
          }
        />
      ) : (
        <div className="pg-layout">
          <PlaygroundSidebar />

          <div className="pg-main">
            <section className="pg-builder" aria-label={copy.tabsLabel}>
              <div className="pg-builder-top">
                <Input
                  className="pg-name-input"
                  aria-label={copy.nameLabel}
                  placeholder={copy.namePlaceholder}
                  value={current.name}
                  onChange={(event) => updateCurrent({ name: event.target.value })}
                />
                <div className="pg-builder-actions">
                  {saveLabel ? (
                    <span className={`pg-dirty${dirty ? ' is-dirty' : ''}`}>{saveLabel}</span>
                  ) : null}
                  <Button
                    variant="ghost"
                    icon={<Terminal size={15} aria-hidden="true" />}
                    onClick={() => {
                      setCurlError(null)
                      setImportOpen(true)
                    }}
                  >
                    {copy.importCurl}
                  </Button>
                  <Button
                    variant="ghost"
                    icon={<Code2 size={15} aria-hidden="true" />}
                    onClick={() => {
                      setSnippetLang('curl')
                      setSnippetsOpen(true)
                    }}
                  >
                    {copy.snippetsButton}
                  </Button>
                  <Button
                    variant="ghost"
                    icon={<ListChecks size={15} aria-hidden="true" />}
                    onClick={() => setTestsOpen(true)}
                  >
                    {es.app.runner.testsButton}
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Save size={15} aria-hidden="true" />}
                    loading={saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? copy.saving : copy.save}
                  </Button>
                </div>
              </div>

              <div className="pg-env-row">
                <Select
                  label={copy.envLabel}
                  value={activeEnvironmentId ?? ''}
                  options={environmentOptions}
                  onChange={(event) => setActiveEnvironment(event.target.value || null)}
                  fieldClassName="pg-env-select"
                />
                <Button
                  variant="ghost"
                  icon={<SlidersHorizontal size={15} aria-hidden="true" />}
                  onClick={() => setVariablesOpen(true)}
                >
                  {copy.variablesButton}
                </Button>
                <Input
                  label={copy.folderLabel}
                  placeholder={copy.folderPlaceholder}
                  value={current.folder ?? ''}
                  list="pg-folder-options"
                  onChange={(event) => {
                    const value = event.target.value
                    updateCurrent({ folder: value.trim().length > 0 ? value : null })
                  }}
                  fieldClassName="pg-folder-field"
                  spellCheck={false}
                />
                <span className="pg-shortcut-hint">
                  {copy.shortcuts.sendHint} · {copy.shortcuts.saveHint}
                </span>
              </div>

              <div className="pg-url-bar">
                <select
                  className="ui-select pg-method-select"
                  data-method={current.method}
                  aria-label={copy.methodLabel}
                  value={current.method}
                  onChange={(event) =>
                    updateCurrent({ method: event.target.value as RequestMethod })
                  }
                >
                  {HTTP_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
                <input
                  className="ui-input pg-url-input"
                  aria-label={copy.urlLabel}
                  placeholder={copy.urlPlaceholder}
                  list="pg-variable-options"
                  value={current.url}
                  onChange={(event) => updateCurrent({ url: event.target.value })}
                  spellCheck={false}
                />
                <button
                  type="button"
                  className={`pg-mock-toggle${mockEnabled ? ' is-active' : ''}`}
                  aria-pressed={mockEnabled}
                  disabled={!current.mock}
                  title={current.mock ? copy.mockToggleTitle : copy.mockNoResponse}
                  onClick={() => setMockEnabled(!mockEnabled)}
                >
                  <Database size={14} aria-hidden="true" />
                  {copy.mockToggle}
                </button>
                {sending ? (
                  <Button
                    variant="secondary"
                    icon={<Square size={14} aria-hidden="true" />}
                    onClick={cancel}
                  >
                    {copy.cancel}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    icon={<Send size={15} aria-hidden="true" />}
                    onClick={() => void send()}
                  >
                    {copy.send}
                  </Button>
                )}
              </div>

              <RequestConfig />
            </section>

            <ResponsePanel />
          </div>
        </div>
      )}

      <datalist id="pg-variable-options">
        {variableNames.map((name) => (
          <option key={name} value={`{{${name}}}`} />
        ))}
      </datalist>
      <datalist id="pg-folder-options">
        {folderNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <VariablesSheet open={variablesOpen} onClose={() => setVariablesOpen(false)} />

      <Dialog
        open={snippetsOpen}
        onClose={() => setSnippetsOpen(false)}
        title={copy.snippetsTitle}
        description={copy.snippetsDescription}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSnippetsOpen(false)}>
              {es.common.close}
            </Button>
            <Button
              variant="primary"
              disabled={!snippet.ok}
              onClick={() => void handleCopySnippet()}
            >
              {copy.snippetsCopy}
            </Button>
          </>
        }
      >
        <div className="pg-snippet">
          <Tabs
            label={copy.snippetsTitle}
            items={[
              { id: 'curl', label: copy.snippets.curl },
              { id: 'fetch', label: copy.snippets.fetch },
              { id: 'js', label: copy.snippets.js }
            ]}
            value={snippetLang}
            onChange={(id) => setSnippetLang(id as 'curl' | 'fetch' | 'js')}
          />
          {snippet.ok ? (
            <pre className="pg-snippet-code" tabIndex={0}>
              <code>{snippet.text}</code>
            </pre>
          ) : (
            <p className="pg-tab-hint">{copy.snippetsError}</p>
          )}
        </div>
      </Dialog>

      <Dialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title={copy.importCurlTitle}
        description={copy.importCurlDescription}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setImportOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              onClick={handleImportCurl}
              disabled={curlText.trim().length === 0}
            >
              {copy.importCurlSubmit}
            </Button>
          </>
        }
      >
        <div className="pg-curl-import">
          <textarea
            className="ui-input pg-body-textarea"
            aria-label={copy.importCurlTitle}
            placeholder={copy.importCurlPlaceholder}
            value={curlText}
            onChange={(event) => {
              setCurlText(event.target.value)
              setCurlError(null)
            }}
            rows={7}
            spellCheck={false}
          />
          {curlError ? (
            <p className="ui-field__error" role="alert">
              {curlError}
            </p>
          ) : null}
        </div>
      </Dialog>

      <RequestTestsDialog
        open={testsOpen}
        onClose={() => setTestsOpen(false)}
        tests={current.tests ?? []}
        extracts={current.extracts ?? []}
        onApply={(tests, extracts) => updateCurrent({ tests, extracts })}
      />

      <RunnerReportDialog
        report={runnerReport}
        running={runnerRunning}
        onClose={clearRunnerReport}
      />
    </div>
  )
}
