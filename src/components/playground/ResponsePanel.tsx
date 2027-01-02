import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  LoaderCircle,
  RefreshCw,
  Send
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Select } from '@/components/ui/Select'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { formatPath } from '@/domain/node/path'
import {
  RESPONSE_FORMATS,
  detectResponseFormat,
  readJsonPath,
  responseToNode,
  type ResponseFormat
} from '@/domain/request'
import { es } from '@/i18n/app-es'
import { localizeMessage, localizeWarning } from '@/i18n/translate'
import { downloadTextFile, formatBytes } from '@/storage'
import { usePlaygroundStore } from '@/stores/playground'
import { useWorkspaceStore } from '@/stores/workspace'
import { ResponseTree } from './ResponseTree'

const copy = es.app.playground.response

const formatOptions = RESPONSE_FORMATS.map((format) => ({
  value: format,
  label: es.common.formats[format]
}))

const JSON_TOKEN =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

function highlightJson(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of text.matchAll(JSON_TOKEN)) {
    const index = match.index ?? 0
    if (index > last) nodes.push(text.slice(last, index))
    const full = match[0]
    const stringToken = match[1]
    const colon = match[2]
    if (stringToken) {
      if (colon) {
        nodes.push(
          <span key={key++} className="pg-json-key">
            {stringToken}
            {colon}
          </span>
        )
      } else {
        nodes.push(
          <span key={key++} className="pg-json-string">
            {full}
          </span>
        )
      }
    } else if (match[3]) {
      nodes.push(
        <span key={key++} className="pg-json-boolean">
          {full}
        </span>
      )
    } else {
      nodes.push(
        <span key={key++} className="pg-json-number">
          {full}
        </span>
      )
    }
    last = index + full.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function statusTone(status: number): 'success' | 'info' | 'warning' | 'danger' {
  if (status >= 500) return 'danger'
  if (status >= 400) return 'warning'
  if (status >= 300) return 'info'
  return 'success'
}

export function ResponsePanel() {
  const response = usePlaygroundStore((state) => state.response)
  const responseError = usePlaygroundStore((state) => state.responseError)
  const sending = usePlaygroundStore((state) => state.sending)
  const lastMissing = usePlaygroundStore((state) => state.lastMissing)
  const send = usePlaygroundStore((state) => state.send)
  const saveMockFromResponse = usePlaygroundStore((state) => state.saveMockFromResponse)
  const setSessionVariable = usePlaygroundStore((state) => state.setSessionVariable)
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)
  const createNode = useWorkspaceStore((state) => state.createNode)
  const workspaceNodes = useWorkspaceStore((state) => state.nodes)
  const { toast } = useToast()
  const navigate = useNavigate()

  const [tab, setTab] = useState<'body' | 'headers' | 'trace'>('body')
  const [bodyView, setBodyView] = useState<'text' | 'tree'>('text')
  const [formatOverride, setFormatOverride] = useState<ResponseFormat>('json')
  const [converting, setConverting] = useState(false)
  const [extractName, setExtractName] = useState('')
  const [extractPath, setExtractPath] = useState('')

  useEffect(() => {
    setTab('body')
    setBodyView('text')
    setFormatOverride('json')
    setConverting(false)
  }, [response])

  const responseTabs = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [
      { id: 'body', label: copy.body },
      { id: 'headers', label: copy.headers }
    ]
    if (response?.local) items.push({ id: 'trace', label: copy.trace })
    return items
  }, [response?.local])

  const detectedFormat = useMemo(
    () => (response ? detectResponseFormat(response.contentType, response.bodyText) : null),
    [response]
  )
  const effectiveFormat: ResponseFormat = detectedFormat ?? formatOverride

  const parsed = useMemo(() => {
    if (!response) return null
    return responseToNode({
      body: response.bodyText,
      contentType: response.contentType,
      format: effectiveFormat,
      url: response.url
    })
  }, [response, effectiveFormat])

  const treeAvailable = Boolean(response && !response.truncated && parsed?.ok)

  const prettyBody = useMemo(() => {
    if (!response) return { text: '', isJson: false }
    if (effectiveFormat === 'json' && !response.truncated && response.bodyText.length > 0) {
      try {
        return { text: JSON.stringify(JSON.parse(response.bodyText), null, 2), isJson: true }
      } catch {
        return { text: response.bodyText, isJson: false }
      }
    }
    return { text: response.bodyText, isJson: false }
  }, [response, effectiveFormat])

  const handleExtract = () => {
    if (!parsed?.ok) return
    const name = extractName.trim()
    if (name.length === 0) {
      toast(copy.extractNameRequired, { tone: 'error' })
      return
    }
    const found = readJsonPath(parsed.data, extractPath)
    if (!found.found) {
      toast(copy.extractMissing, { tone: 'warning' })
      return
    }
    const value =
      typeof found.value === 'string' ? found.value : JSON.stringify(found.value ?? null)
    setSessionVariable(name, value)
    toast(copy.extractSaved.replace('{{name}}', name), {
      tone: 'success',
      detail: `${name} = ${value.length > 80 ? `${value.slice(0, 80)}…` : value}`
    })
  }

  const handleSaveMock = () => {
    const saved = saveMockFromResponse()
    toast(saved ? copy.mockSaved : copy.mockNoResponse, { tone: saved ? 'success' : 'error' })
  }

  const handleCopyBody = async () => {
    if (!response) return
    try {
      await navigator.clipboard.writeText(prettyBody.text)
      toast(copy.copiedBody, { tone: 'success' })
    } catch {
      toast(copy.copyError, { tone: 'error' })
    }
  }

  const handleDownloadBody = () => {
    if (!response) return
    const extensions: Record<string, string> = {
      json: 'json',
      toml: 'toml',
      xml: 'xml',
      csv: 'csv',
      text: 'txt'
    }
    const extension = extensions[effectiveFormat] ?? 'txt'
    const ok = downloadTextFile(
      `respuesta.${extension}`,
      prettyBody.text,
      response.contentType ?? undefined
    )
    toast(ok ? copy.downloadedBody : copy.downloadError, { tone: ok ? 'success' : 'error' })
  }

  const handleConvert = async () => {
    if (!response || converting) return
    const baseName = 'respuesta_'
    const existing = workspaceNodes.filter((node) => node.name.startsWith(baseName)).length
    const result = responseToNode({
      body: response.bodyText,
      contentType: response.contentType,
      format: effectiveFormat,
      url: response.url,
      index: existing + 1
    })
    if (!result.ok) {
      toast(`${copy.convertError}: ${localizeMessage(result.error.message)}`, { tone: 'error' })
      return
    }
    setConverting(true)
    const created = await createNode({
      name: result.suggestedName,
      format: result.format,
      data: result.data
    })
    setConverting(false)
    if (!created.ok) {
      toast(
        created.code === 'quota_exceeded' ? es.app.workspace.create.quotaError : copy.convertError,
        { tone: 'error' }
      )
      return
    }
    toast(result.warnings.length > 0 ? copy.convertCreatedWarnings : copy.convertCreated, {
      tone: result.warnings.length > 0 ? 'warning' : 'success'
    })
    navigate(`/app/nodos/${created.value.id}`)
  }

  return (
    <section className="pg-response" aria-labelledby="pg-response-title">
      <h2 id="pg-response-title" className="sr-only">
        {copy.title}
      </h2>

      {lastMissing.length > 0 ? (
        <div className="pg-notice pg-notice--warning" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>
            {copy.missing} <code>{lastMissing.join(', ')}</code>
          </span>
        </div>
      ) : null}

      {sending ? (
        <div className="pg-response-card pg-response-sending" aria-live="polite">
          <LoaderCircle className="ui-spin pg-response-spinner" size={22} aria-hidden="true" />
          <div>
            <strong>{copy.sending}</strong>
            <p>{copy.cancelHint}</p>
          </div>
          <div className="pg-skeleton" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      ) : responseError ? (
        <div className="pg-response-card pg-response-error" role="alert">
          <span className="pg-response-error-icon" aria-hidden="true">
            <AlertTriangle size={20} />
          </span>
          <div className="pg-response-error-body">
            <strong>
              {responseError.kind === 'aborted'
                ? copy.abortedTitle
                : responseError.kind === 'network'
                  ? copy.networkTitle
                  : copy.invalidTitle}
            </strong>
            <p>
              {responseError.kind === 'aborted'
                ? copy.abortedText
                : responseError.kind === 'network'
                  ? copy.networkText
                  : responseError.message}
            </p>
            {responseError.kind === 'network' && responseError.message ? (
              <p className="pg-error-detail">{localizeMessage(responseError.message)}</p>
            ) : null}
            {responseError.kind === 'network' ? (
              <p className="pg-tab-hint">{copy.proxyGuestHint}</p>
            ) : null}
            <div className="pg-response-error-actions">
              {responseError.kind !== 'invalid_request' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw size={14} aria-hidden="true" />}
                  onClick={() => void send()}
                >
                  {copy.retry}
                </Button>
              ) : null}
              {responseError.kind === 'network' ? (
                <Button variant="ghost" size="sm" onClick={openAuthNotice}>
                  {copy.connectGithub}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : !response ? (
        <div className="pg-response-card pg-response-idle">
          <span className="pg-response-idle-icon" aria-hidden="true">
            <Send size={20} />
          </span>
          <div>
            <strong>{copy.idleTitle}</strong>
            <p>{copy.idleText}</p>
          </div>
        </div>
      ) : (
        <div className="pg-response-card pg-response-result">
          <div className="pg-response-top">
            <div className="pg-response-meta">
              <span
                className={`pg-status pg-status--${statusTone(response.status)}`}
                data-status={response.status}
              >
                {response.status} {response.statusText}
              </span>
              {response.mock ? <span className="pg-mock-badge">{copy.mockBadge}</span> : null}
              <span className="pg-meta-item">{response.durationMs} ms</span>
              <span className="pg-meta-item">{formatBytes(response.bodyBytes)}</span>
              <Button
                variant="ghost"
                size="sm"
                icon={<BookmarkPlus size={14} aria-hidden="true" />}
                disabled={Boolean(response.mock)}
                onClick={handleSaveMock}
              >
                {copy.saveMock}
              </Button>
            </div>
            <Tabs
              label={copy.title}
              items={responseTabs}
              value={tab}
              onChange={(id) => setTab(id as 'body' | 'headers' | 'trace')}
            />
          </div>

          {response.local ? (
            <div className="pg-notice pg-notice--info pg-local-banner" role="status">
              <span className="pg-local-badge">{es.app.playground.localApis.sandboxBadge}</span>
              <span>
                <strong>{response.local.apiName ?? response.local.apiSlug}</strong>
                {response.local.endpointName ? ` · ${response.local.endpointName}` : ''} —{' '}
                {copy.localBanner}
              </span>
            </div>
          ) : null}

          {response.truncated ? (
            <div className="pg-notice pg-notice--warning" role="status">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>{copy.truncated}</span>
            </div>
          ) : null}

          {tab === 'body' ? (
            <>
              <div className="pg-body-bar">
                <div className="pg-seg" role="group" aria-label={copy.body}>
                  <button
                    type="button"
                    className={`pg-seg-btn${bodyView === 'text' ? ' is-active' : ''}`}
                    aria-pressed={bodyView === 'text'}
                    onClick={() => setBodyView('text')}
                  >
                    {copy.text}
                  </button>
                  <button
                    type="button"
                    className={`pg-seg-btn${bodyView === 'tree' ? ' is-active' : ''}`}
                    aria-pressed={bodyView === 'tree'}
                    disabled={!treeAvailable}
                    title={!treeAvailable ? copy.parseError : undefined}
                    onClick={() => setBodyView('tree')}
                  >
                    {copy.tree}
                  </button>
                </div>
                <div className="pg-body-tools">
                  {detectedFormat === null ? (
                    <Select
                      label={copy.formatLabel}
                      value={formatOverride}
                      options={formatOptions}
                      onChange={(event) => {
                        setFormatOverride(event.target.value as ResponseFormat)
                        setBodyView('text')
                      }}
                      fieldClassName="pg-format-select"
                    />
                  ) : null}
                  <IconButton label={copy.copyBody} size="sm" onClick={() => void handleCopyBody()}>
                    <Copy size={14} aria-hidden="true" />
                  </IconButton>
                  <IconButton label={copy.downloadBody} size="sm" onClick={handleDownloadBody}>
                    <Download size={14} aria-hidden="true" />
                  </IconButton>
                </div>
              </div>

              {bodyView === 'tree' && treeAvailable && parsed?.ok ? (
                <ResponseTree data={parsed.data} />
              ) : response.bodyText.length === 0 ? (
                <p className="pg-empty-body">{copy.emptyBody}</p>
              ) : (
                <pre className="pg-response-code" tabIndex={0}>
                  <code>
                    {prettyBody.isJson ? highlightJson(prettyBody.text) : prettyBody.text}
                  </code>
                </pre>
              )}

              {bodyView === 'tree' && !treeAvailable && parsed && !parsed.ok ? (
                <p className="pg-tab-hint">
                  {copy.parseError} {localizeMessage(parsed.error.message)}
                </p>
              ) : null}

              {parsed?.ok ? (
                <form
                  className="pg-extract"
                  onSubmit={(event) => {
                    event.preventDefault()
                    handleExtract()
                  }}
                >
                  <input
                    className="ui-input pg-extract-input"
                    aria-label={copy.extractName}
                    placeholder={copy.extractNamePlaceholder}
                    value={extractName}
                    onChange={(event) => setExtractName(event.target.value)}
                    spellCheck={false}
                  />
                  <input
                    className="ui-input pg-extract-input pg-extract-path"
                    aria-label={copy.extractPath}
                    placeholder={copy.extractPathPlaceholder}
                    value={extractPath}
                    onChange={(event) => setExtractPath(event.target.value)}
                    spellCheck={false}
                  />
                  <Button variant="secondary" size="sm" type="submit">
                    {copy.extractSave}
                  </Button>
                </form>
              ) : null}
            </>
          ) : tab === 'headers' ? (
            <div className="pg-headers-panel">
              {response.headers.length === 0 ? (
                <p className="pg-empty-body">{copy.noHeaders}</p>
              ) : (
                <ul className="pg-headers-list">
                  {response.headers.map((header) => (
                    <li key={header.key}>
                      <code>{header.key}</code>
                      <span>{header.value}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : response.local ? (
            <div className="pg-local-trace">
              <p className="pg-tab-hint">
                {copy.localApiLabel}: {response.local.apiName ?? response.local.apiSlug}
                {response.local.endpointName
                  ? ` · ${copy.localEndpointLabel}: ${response.local.endpointName}`
                  : ''}
              </p>
              {response.local.trace.length === 0 ? (
                <p className="pg-empty-body">{copy.traceEmpty}</p>
              ) : (
                <ol className="pg-trace-list">
                  {response.local.trace.map((entry, index) => (
                    <li
                      key={`${entry.stepId}-${index}`}
                      className={`pg-trace-item${entry.ok ? ' is-ok' : ' is-error'}`}
                    >
                      <div className="pg-trace-head">
                        <span aria-hidden="true">{entry.ok ? '✓' : '✗'}</span>
                        <strong>{entry.name || entry.stepId}</strong>
                        <code>{entry.type}</code>
                        <span className="pg-trace-ms">{entry.durationMs} ms</span>
                      </div>
                      {entry.ok ? (
                        entry.outputPreview !== undefined ? (
                          <pre className="pg-trace-output">
                            {JSON.stringify(entry.outputPreview, null, 2)}
                          </pre>
                        ) : null
                      ) : (
                        <p className="pg-trace-error">{localizeMessage(entry.error ?? '')}</p>
                      )}
                      {entry.warnings && entry.warnings.length > 0 ? (
                        <ul className="pg-trace-warnings">
                          {entry.warnings.map((warning, warningIndex) => (
                            <li key={warningIndex}>{warning}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
              {response.local.logs.length > 0 ? (
                <div className="pg-local-logs">
                  <h3>{copy.logs}</h3>
                  <ul>
                    {response.local.logs.map((line, index) => (
                      <li key={index}>{localizeMessage(line)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {parsed?.ok && parsed.warnings.length > 0 ? (
            <ul className="pg-response-warnings">
              {parsed.warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`}>
                  <AlertTriangle size={13} aria-hidden="true" />
                  <span>
                    {localizeWarning(warning)}
                    {warning.path && warning.path.length > 0 ? (
                      <code> ({formatPath(warning.path)})</code>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="pg-response-foot">
            {parsed && !parsed.ok && !response.truncated ? (
              <span className="pg-foot-hint">
                {copy.parseError} {localizeMessage(parsed.error.message)}
              </span>
            ) : (
              <span className="pg-foot-hint">
                {parsed?.ok && !response.truncated ? (
                  <>
                    <Check size={13} aria-hidden="true" /> {es.common.formats[parsed.format]}
                  </>
                ) : (
                  copy.truncated
                )}
              </span>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={<FileText size={14} aria-hidden="true" />}
              loading={converting}
              disabled={!treeAvailable}
              onClick={() => void handleConvert()}
            >
              {converting ? copy.converting : copy.convert}
            </Button>
          </div>
        </div>
      )}

      {sending ? (
        <span className="sr-only" role="status">
          {copy.sending}
        </span>
      ) : null}
    </section>
  )
}
