import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Select } from '@/components/ui/Select'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { buildSamplePath, buildSampleRequest } from '@/domain/api'
import type { ApiEndpoint, EndpointRequestData } from '@/domain/api/types'
import type { RunResult } from '@/domain/flows/types'
import type { RequestAssertion } from '@/domain/runner/types'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { useApisStore } from '@/stores/apis'
import { JsonTextarea } from './JsonTextarea'

const copy = es.app.apis.test
const EMPTY_HISTORY: import('@/stores/apis').ApiTestRun[] = []

export interface EndpointTestTabProps {
  endpoint: ApiEndpoint
  onRun: (request: EndpointRequestData) => Promise<RunResult>
  onTestsChange?: (tests: RequestAssertion[]) => void
}

function sampleState(endpoint: ApiEndpoint) {
  const sample = buildSampleRequest(endpoint.input)
  return {
    params: JSON.stringify(sample.params, null, 2),
    query: JSON.stringify(sample.query, null, 2),
    headers: JSON.stringify(sample.headers, null, 2),
    body:
      sample.body === undefined || sample.body === null ? '' : JSON.stringify(sample.body, null, 2)
  }
}

function parseRecord(
  text: string,
  label: string
): { ok: true; value: Record<string, string> } | { ok: false; message: string } {
  const trimmed = text.trim()
  if (trimmed.length === 0) return { ok: true, value: {} }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed) as unknown
  } catch {
    return { ok: false, message: `${copy.invalidJson}: ${label}` }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: `${label}: ${es.app.apis.flow.jsonObjectRequired}` }
  }
  const record: Record<string, string> = {}
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (value === null || value === undefined) continue
    record[key] =
      typeof value === 'string'
        ? value
        : typeof value === 'number' || typeof value === 'boolean'
          ? String(value)
          : JSON.stringify(value)
  }
  return { ok: true, value: record }
}

function statusTone(status: number): BadgeTone {
  if (status >= 200 && status < 300) return 'success'
  if (status >= 400 && status < 500) return 'warning'
  if (status >= 500) return 'danger'
  return 'info'
}

function formatBody(body: unknown, format: RunResult['format']): string {
  if (body === undefined) return ''
  if (typeof body === 'string') return body
  if (body === null) return format === 'json' ? 'null' : ''
  try {
    return JSON.stringify(body, null, 2)
  } catch {
    return String(body)
  }
}

function utf8Size(text: string): number {
  return new TextEncoder().encode(text).length
}

export function EndpointTestTab({ endpoint, onRun, onTestsChange }: EndpointTestTabProps) {
  const { toast } = useToast()
  const endpointHistory = useApisStore((state) => state.testHistory[endpoint.id])
  const history = endpointHistory ?? EMPTY_HISTORY
  const [sample, setSample] = useState(() => sampleState(endpoint))
  const [sampleVersion, setSampleVersion] = useState(0)
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [resultTab, setResultTab] = useState('body')
  const storedStatus =
    endpoint.tests?.find((item) => item.kind === 'status' && item.enabled !== false)?.value ?? ''
  const storedContains =
    endpoint.tests?.find((item) => item.kind === 'contains' && item.enabled !== false)?.value ?? ''
  const [expectStatus, setExpectStatus] = useState(storedStatus)
  const [expectContains, setExpectContains] = useState(storedContains)
  const [traceIndex, setTraceIndex] = useState<number | null>(null)
  const [tracePlaying, setTracePlaying] = useState(false)

  useEffect(() => {
    if (!tracePlaying || !result) return
    if (traceIndex === null) {
      setTraceIndex(0)
      return
    }
    if (traceIndex >= result.trace.length - 1) {
      setTracePlaying(false)
      return
    }
    const timer = window.setTimeout(() => setTraceIndex(traceIndex + 1), 650)
    return () => window.clearTimeout(timer)
  }, [tracePlaying, traceIndex, result])

  const update = (field: keyof typeof sample, value: string) => {
    setSample((prev) => ({ ...prev, [field]: value }))
  }

  const handleReset = () => {
    setSample(sampleState(endpoint))
    setSampleVersion((version) => version + 1)
    setErrors({})
    setResult(null)
    setTraceIndex(null)
    setTracePlaying(false)
  }

  const emitTests = (nextStatus: string, nextContains: string) => {
    if (!onTestsChange) return
    const others = (endpoint.tests ?? []).filter(
      (item) => item.kind !== 'status' && item.kind !== 'contains'
    )
    const next: RequestAssertion[] = [...others]
    if (nextStatus.trim().length > 0) {
      next.push({ id: 'status', kind: 'status', value: nextStatus.trim(), enabled: true })
    }
    if (nextContains.trim().length > 0) {
      next.push({ id: 'contains', kind: 'contains', value: nextContains, enabled: true })
    }
    onTestsChange(next)
  }

  const handleRun = async () => {
    const parsedParams = parseRecord(sample.params, copy.paramsLabel)
    const parsedQuery = parseRecord(sample.query, copy.queryLabel)
    const parsedHeaders = parseRecord(sample.headers, copy.headersLabel)
    let body: unknown
    let bodyError: string | null = null
    if (sample.body.trim().length > 0) {
      try {
        body = JSON.parse(sample.body) as unknown
      } catch {
        bodyError = copy.invalidJson
      }
    }
    const nextErrors: Record<string, string | null> = {
      params: parsedParams.ok ? null : parsedParams.message,
      query: parsedQuery.ok ? null : parsedQuery.message,
      headers: parsedHeaders.ok ? null : parsedHeaders.message,
      body: bodyError
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return
    if (!parsedParams.ok || !parsedQuery.ok || !parsedHeaders.ok) return

    setRunning(true)
    try {
      const run = await onRun({
        params: parsedParams.value,
        query: parsedQuery.value,
        headers: parsedHeaders.value,
        body
      })
      setResult(run)
      setResultTab('body')
      setTraceIndex(null)
      setTracePlaying(false)
      const totalMs = run.trace.reduce((total, entry) => total + entry.durationMs, 0)
      toast(run.status < 400 ? copy.success : copy.error, {
        tone: run.status < 400 ? 'success' : 'error',
        detail: `${copy.status}: ${run.status} · ${copy.duration}: ${totalMs} ms`
      })
    } finally {
      setRunning(false)
    }
  }

  // Params iniciales para la ruta concreta (se leen del JSON si es válido).
  let concretePath = endpoint.path
  try {
    const parsed = JSON.parse(sample.params) as Record<string, unknown>
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const values: Record<string, string> = {}
      for (const [key, value] of Object.entries(parsed)) {
        if (value !== null && value !== undefined) values[key] = String(value)
      }
      concretePath = buildSamplePath(endpoint.path, values)
    }
  } catch {
    /* mantiene la ruta patrón si el JSON aún no es válido */
  }

  return (
    <div className="ap-test">
      <section className="ap-panel" aria-labelledby="ap-test-title">
        <header className="ap-panel-head">
          <div>
            <h2 id="ap-test-title">{copy.title}</h2>
            <p>{copy.hint}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcw size={14} aria-hidden="true" />}
            onClick={handleReset}
          >
            {copy.resetSample}
          </Button>
        </header>

        <div className="ap-test-runtime">
          <Select
            label={copy.runtimeLabel}
            value="local"
            hint={copy.serverGuestHint}
            options={[
              { value: 'local', label: copy.runtimeLocal },
              { value: 'server', label: copy.runtimeServer, disabled: true }
            ]}
          />
          <div className="ap-test-summary">
            <Badge tone="brand">{endpoint.method}</Badge>
            <code>{concretePath}</code>
          </div>
        </div>

        <div className="ap-config-grid">
          <JsonTextarea
            key={`params-${sampleVersion}`}
            label={copy.paramsLabel}
            value={JSON.parse(sample.params || '{}') as unknown}
            onChange={(value) => update('params', JSON.stringify(value, null, 2))}
            onError={(message) => setErrors((prev) => ({ ...prev, params: message }))}
            rows={3}
          />
          <JsonTextarea
            key={`query-${sampleVersion}`}
            label={copy.queryLabel}
            value={JSON.parse(sample.query || '{}') as unknown}
            onChange={(value) => update('query', JSON.stringify(value, null, 2))}
            onError={(message) => setErrors((prev) => ({ ...prev, query: message }))}
            rows={3}
          />
          <JsonTextarea
            key={`headers-${sampleVersion}`}
            label={copy.headersLabel}
            value={JSON.parse(sample.headers || '{}') as unknown}
            onChange={(value) => update('headers', JSON.stringify(value, null, 2))}
            onError={(message) => setErrors((prev) => ({ ...prev, headers: message }))}
            rows={3}
          />
          <JsonTextarea
            key={`body-${sampleVersion}`}
            label={copy.bodyLabel}
            value={sample.body}
            onChange={(value) =>
              update('body', typeof value === 'string' ? value : JSON.stringify(value, null, 2))
            }
            onError={(message) => setErrors((prev) => ({ ...prev, body: message }))}
            allowPlainText
            rows={5}
          />
        </div>

        {Object.values(errors).some(Boolean) ? (
          <ul className="ap-form-error" role="alert">
            {Object.values(errors)
              .filter(Boolean)
              .map((message, index) => (
                <li key={`${message}-${index}`}>{message}</li>
              ))}
          </ul>
        ) : null}

        <div className="ap-test-expect">
          <h3>{copy.expectTitle}</h3>
          <div className="ap-config-grid">
            <Input
              label={copy.expectStatus}
              placeholder={copy.expectStatusPlaceholder}
              value={expectStatus}
              inputMode="numeric"
              onChange={(event) => {
                const value = event.target.value.replace(/[^0-9]/g, '')
                setExpectStatus(value)
                emitTests(value, expectContains)
              }}
            />
            <Input
              label={copy.expectContains}
              placeholder={copy.expectContainsPlaceholder}
              value={expectContains}
              onChange={(event) => {
                const value = event.target.value
                setExpectContains(value)
                emitTests(expectStatus, value)
              }}
            />
          </div>
          {result ? (
            <ul className="ap-expect-list">
              {expectStatus.trim().length > 0 ? (
                <li className={result.status === Number(expectStatus) ? 'is-ok' : 'is-error'}>
                  {result.status === Number(expectStatus) ? '✓' : '✗'} {copy.expectStatusOk} (
                  {expectStatus})
                </li>
              ) : null}
              {expectContains.trim().length > 0 ? (
                <li
                  className={
                    formatBody(result.body, result.format).includes(expectContains)
                      ? 'is-ok'
                      : 'is-error'
                  }
                >
                  {formatBody(result.body, result.format).includes(expectContains) ? '✓' : '✗'}{' '}
                  {formatBody(result.body, result.format).includes(expectContains)
                    ? copy.expectContainsOk
                    : copy.expectContainsFail}{' '}
                  ({expectContains})
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>

        <div className="ap-test-actions">
          <Button
            variant="primary"
            loading={running}
            icon={<Play size={15} aria-hidden="true" />}
            onClick={() => void handleRun()}
          >
            {running ? copy.running : copy.run}
          </Button>
        </div>
      </section>

      {result ? (
        <section className="ap-panel ap-result" aria-labelledby="ap-result-title">
          <header className="ap-panel-head">
            <div>
              <h2 id="ap-result-title">{copy.resultTitle}</h2>
              <div className="ap-result-meta">
                <Badge tone={statusTone(result.status)}>
                  {copy.status}: {result.status}
                </Badge>
                <span>
                  {copy.duration}:{' '}
                  {result.trace.reduce((total, item) => total + item.durationMs, 0)} ms
                </span>
                <span>
                  {copy.size}: {utf8Size(formatBody(result.body, result.format))} B
                </span>
                <Badge tone={result.status < 400 ? 'success' : 'danger'}>
                  {result.status < 400 ? copy.success : copy.error}
                </Badge>
              </div>
            </div>
          </header>

          <Tabs
            label={copy.resultTitle}
            value={resultTab}
            onChange={setResultTab}
            items={[
              { id: 'body', label: copy.body },
              { id: 'headers', label: `${copy.headers} (${Object.keys(result.headers).length})` },
              { id: 'trace', label: `${copy.trace} (${result.trace.length})` },
              { id: 'logs', label: copy.logs }
            ]}
          />

          {resultTab === 'body' ? (
            <pre className="ap-code ap-result-body">{formatBody(result.body, result.format)}</pre>
          ) : null}

          {resultTab === 'headers' ? (
            Object.keys(result.headers).length === 0 ? (
              <p className="ap-panel-empty">{copy.traceEmpty}</p>
            ) : (
              <dl className="ap-headers">
                {Object.entries(result.headers).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )
          ) : null}

          {resultTab === 'trace' ? (
            result.trace.length === 0 ? (
              <p className="ap-panel-empty">{copy.traceEmpty}</p>
            ) : (
              <>
                <div className="ap-trace-controls">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={
                      tracePlaying ? (
                        <Pause size={14} aria-hidden="true" />
                      ) : (
                        <Play size={14} aria-hidden="true" />
                      )
                    }
                    onClick={() => {
                      if (tracePlaying) setTracePlaying(false)
                      else {
                        if (traceIndex === null || traceIndex >= result.trace.length - 1) {
                          setTraceIndex(0)
                        }
                        setTracePlaying(true)
                      }
                    }}
                  >
                    {tracePlaying ? copy.tracePause : copy.tracePlay}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<SkipBack size={14} aria-hidden="true" />}
                    aria-label={copy.tracePrev}
                    disabled={traceIndex === null || traceIndex <= 0}
                    onClick={() => {
                      setTracePlaying(false)
                      setTraceIndex((index) => Math.max(0, (index ?? 0) - 1))
                    }}
                  >
                    <span className="sr-only">{copy.tracePrev}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<SkipForward size={14} aria-hidden="true" />}
                    aria-label={copy.traceNext}
                    disabled={traceIndex === null || traceIndex >= result.trace.length - 1}
                    onClick={() => {
                      setTracePlaying(false)
                      setTraceIndex((index) => Math.min(result.trace.length - 1, (index ?? -1) + 1))
                    }}
                  >
                    <span className="sr-only">{copy.traceNext}</span>
                  </Button>
                  <span className="ap-trace-step" aria-live="polite">
                    {copy.traceStep
                      .replace('{current}', String((traceIndex ?? -1) + 1))
                      .replace('{total}', String(result.trace.length))}
                  </span>
                </div>
                <ol className="ap-trace">
                  {result.trace.map((entry, index) => (
                    <li
                      key={`${entry.stepId}-${index}`}
                      className={`${entry.ok ? 'ap-trace-item is-ok' : 'ap-trace-item is-error'}${
                        traceIndex === index ? ' is-current' : ''
                      }`}
                      onClick={() => {
                        setTracePlaying(false)
                        setTraceIndex(index)
                      }}
                    >
                      <div className="ap-trace-head">
                        <span className="ap-trace-status" aria-hidden="true">
                          {entry.ok ? '✓' : '✗'}
                        </span>
                        <strong>{entry.name || entry.stepId}</strong>
                        <code>{entry.type}</code>
                        <span className="ap-trace-ms">{entry.durationMs} ms</span>
                      </div>
                      {entry.ok ? (
                        entry.outputPreview !== undefined ? (
                          <pre className="ap-trace-output">
                            {JSON.stringify(entry.outputPreview, null, 2)}
                          </pre>
                        ) : null
                      ) : (
                        <p className="ap-trace-error">{localizeMessage(entry.error ?? '')}</p>
                      )}
                      {entry.warnings && entry.warnings.length > 0 ? (
                        <ul className="ap-trace-warnings">
                          {entry.warnings.map((warning, warningIndex) => (
                            <li key={warningIndex}>{warning}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </>
            )
          ) : null}

          {resultTab === 'logs' ? (
            result.logs.length === 0 ? (
              <p className="ap-panel-empty">{copy.traceEmpty}</p>
            ) : (
              <ul className="ap-logs">
                {result.logs.map((line, index) => (
                  <li key={index}>{localizeMessage(line)}</li>
                ))}
              </ul>
            )
          ) : null}
        </section>
      ) : (
        <EmptyState className="ws-card" title={copy.title} text={copy.emptyText} />
      )}
      {history.length > 0 ? (
        <section className="ap-panel ap-test-history" aria-labelledby="ap-test-history-title">
          <header className="ap-panel-head">
            <h2 id="ap-test-history-title">{copy.historyTitle}</h2>
          </header>
          <ul>
            {history.map((entry, index) => (
              <li key={`${entry.at}-${index}`}>
                <span className="ap-test-history-time">
                  {new Intl.DateTimeFormat('es', { timeStyle: 'medium' }).format(
                    new Date(entry.at)
                  )}
                </span>
                <Badge tone={statusTone(entry.result.status)}>{entry.result.status}</Badge>
                <span>
                  {entry.result.trace.reduce((total, item) => total + item.durationMs, 0)} ms
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setResult(entry.result)
                    setResultTab('body')
                  }}
                >
                  {copy.historyShow}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
