import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import type { ResponseConfig } from '@/domain/api/types'
import { FLOW_RESPONSE_FORMATS, type FlowResponseFormat } from '@/domain/flows/types'
import type { KeyValueEntry } from '@/domain/request'
import { es } from '@/i18n/app-es'
import { KeyValueEditor } from '../playground/KeyValueEditor'
import { JsonTextarea } from './JsonTextarea'

const copy = es.app.apis.responseSection

export interface EndpointResponseTabProps {
  response: ResponseConfig
  onChange: (response: ResponseConfig) => void
  onDraftInvalidChange?: (invalid: boolean) => void
}

function toEntries(headers: Record<string, string> | undefined): KeyValueEntry[] {
  return Object.entries(headers ?? {}).map(([key, value]) => ({ key, value, enabled: true }))
}

function toRecord(entries: KeyValueEntry[]): Record<string, string> {
  const record: Record<string, string> = {}
  for (const entry of entries) {
    const key = entry.key.trim()
    if (key.length > 0) record[key] = entry.value
  }
  return record
}

export function EndpointResponseTab({
  response,
  onChange,
  onDraftInvalidChange
}: EndpointResponseTabProps) {
  const headersKey = JSON.stringify(response.headers ?? {})
  const [entries, setEntries] = useState<KeyValueEntry[]>(() => toEntries(response.headers))

  useEffect(() => {
    const current = toRecord(entries)
    if (JSON.stringify(current) !== JSON.stringify(response.headers ?? {})) {
      setEntries(toEntries(response.headers))
    }
    // Solo resincroniza cuando las cabeceras externas cambian.
  }, [headersKey])

  useEffect(() => {
    onDraftInvalidChange?.(false)
  }, [onDraftInvalidChange])

  const updateEntries = (next: KeyValueEntry[]) => {
    setEntries(next)
    onChange({ ...response, headers: toRecord(next) })
  }

  return (
    <section className="ap-panel" aria-labelledby="ap-response-title">
      <header className="ap-panel-head">
        <div>
          <h2 id="ap-response-title">{copy.title}</h2>
          <p>{copy.hint}</p>
        </div>
      </header>

      <div className="ap-config-grid">
        <Input
          label={copy.statusLabel}
          type="number"
          min={100}
          max={599}
          value={String(response.status)}
          onChange={(event) => {
            const parsed = Number(event.target.value)
            onChange({
              ...response,
              status: Number.isFinite(parsed) ? Math.trunc(parsed) : 200
            })
          }}
        />
        <Select
          label={copy.formatLabel}
          value={response.format}
          options={FLOW_RESPONSE_FORMATS.map((format) => ({
            value: format,
            label: format.toUpperCase()
          }))}
          onChange={(event) =>
            onChange({ ...response, format: event.target.value as FlowResponseFormat })
          }
        />
        <div className="ap-response-headers">
          <span className="ui-field__label">{copy.headersLabel}</span>
          <KeyValueEditor
            entries={entries}
            onChange={updateEntries}
            sectionLabel={copy.headersLabel}
            addLabel={copy.addHeader}
            showEnabled={false}
          />
        </div>
        <JsonTextarea
          label={copy.bodyLabel}
          value={response.body ?? ''}
          onChange={(value) =>
            onChange({
              ...response,
              body: value === '' ? null : (value as ResponseConfig['body'])
            })
          }
          allowPlainText
          rows={6}
        />
      </div>
      <p className="ap-field-hint">{copy.bodyTextHint}</p>
    </section>
  )
}
