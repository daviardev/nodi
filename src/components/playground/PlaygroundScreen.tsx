import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Save, Send, SlidersHorizontal, Square } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { HTTP_METHODS, type RequestMethod } from '@/domain/request'
import { es } from '@/i18n/es'
import { usePlaygroundStore } from '@/stores/playground'
import { PlaygroundSidebar } from './PlaygroundSidebar'
import { RequestConfig } from './RequestConfig'
import { ResponsePanel } from './ResponsePanel'
import { VariablesSheet } from './VariablesSheet'

const copy = es.app.playground

export function PlaygroundScreen() {
  const status = usePlaygroundStore((state) => state.status)
  const loadError = usePlaygroundStore((state) => state.loadError)
  const current = usePlaygroundStore((state) => state.current)
  const dirty = usePlaygroundStore((state) => state.dirty)
  const sending = usePlaygroundStore((state) => state.sending)
  const environments = usePlaygroundStore((state) => state.environments)
  const activeEnvironmentId = usePlaygroundStore((state) => state.activeEnvironmentId)
  const init = usePlaygroundStore((state) => state.init)
  const updateCurrent = usePlaygroundStore((state) => state.updateCurrent)
  const setActiveEnvironment = usePlaygroundStore((state) => state.setActiveEnvironment)
  const saveCurrent = usePlaygroundStore((state) => state.saveCurrent)
  const send = usePlaygroundStore((state) => state.send)
  const cancel = usePlaygroundStore((state) => state.cancel)
  const refreshLocalApis = usePlaygroundStore((state) => state.refreshLocalApis)
  const useLocalEndpoint = usePlaygroundStore((state) => state.useLocalEndpoint)
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedQuery = useRef(false)
  const { toast } = useToast()

  const [saving, setSaving] = useState(false)
  const [variablesOpen, setVariablesOpen] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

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
                  value={current.url}
                  onChange={(event) => updateCurrent({ url: event.target.value })}
                  spellCheck={false}
                />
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

      <VariablesSheet open={variablesOpen} onClose={() => setVariablesOpen(false)} />
    </div>
  )
}
