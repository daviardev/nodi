import { CheckCircle2, CircleX } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import type { RunnerReport } from '@/domain/runner/types'
import { es } from '@/i18n/app-es'

const copy = es.app.runner

interface RunnerReportDialogProps {
  report: RunnerReport | null
  running: boolean
  onClose: () => void
}

export function RunnerReportDialog({ report, running, onClose }: RunnerReportDialogProps) {
  const open = running || report !== null
  const summary = report
    ? copy.reportSummary
        .replace('{passed}', String(report.passed))
        .replace('{total}', String(report.total))
    : ''
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!running) onClose()
      }}
      title={copy.reportTitle}
      description={report?.scope ? `${copy.reportScope}: ${report.scope}` : undefined}
      size="lg"
      footer={
        <Button variant="secondary" disabled={running} onClick={onClose}>
          {copy.close}
        </Button>
      }
    >
      <div className="run-report" aria-live="polite">
        {running ? (
          <p className="run-report-running">
            <span className="ws-loading-dot" aria-hidden="true" />
            {copy.running}
          </p>
        ) : null}
        {report ? (
          <>
            <div className="run-report-summary">
              <Badge tone={report.failed === 0 ? 'success' : 'danger'}>{summary}</Badge>
              {report.failed > 0 ? (
                <span className="run-report-failed">
                  {report.failed} {copy.failed.toLowerCase()}
                </span>
              ) : null}
            </div>
            <ul className="run-report-items">
              {report.items.map((item, index) => (
                <li
                  key={`${item.requestId}-${index}`}
                  className={`run-report-item${item.ok ? ' is-ok' : ' is-error'}`}
                >
                  <div className="run-report-item-head">
                    {item.ok ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <CircleX size={16} aria-hidden="true" />
                    )}
                    <span className="pg-method-badge" data-method={item.method}>
                      {item.method}
                    </span>
                    <strong>{item.name}</strong>
                    <span className="run-report-item-meta">
                      {item.status !== null ? `HTTP ${item.status}` : copy.errorLabel} ·{' '}
                      {item.durationMs} ms · {item.ok ? copy.passed : copy.failed}
                    </span>
                  </div>
                  <code className="run-report-url">{item.url}</code>
                  {item.error ? <p className="run-report-error">{item.error}</p> : null}
                  {item.assertions.length > 0 ? (
                    <ul className="run-report-checks">
                      {item.assertions.map((result) => (
                        <li
                          key={result.assertion.id}
                          className={result.passed ? 'is-ok' : 'is-error'}
                        >
                          <span>{result.passed ? '✓' : '✗'}</span>
                          <span>{copy.kinds[result.assertion.kind]}</span>
                          <code>{result.detail}</code>
                        </li>
                      ))}
                    </ul>
                  ) : !item.error ? (
                    <p className="run-report-note">{copy.noAssertions}</p>
                  ) : null}
                  {Object.keys(item.extracts).length > 0 ? (
                    <p className="run-report-extracts">
                      <span>{copy.extractsShort}:</span>{' '}
                      {Object.entries(item.extracts).map(([key, value]) => (
                        <code key={key}>
                          {key}={value}
                        </code>
                      ))}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
