import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import type { ResponseConfig } from '@/domain/api/types'
import { FLOW_RESPONSE_FORMATS, type FlowResponseFormat } from '@/domain/flows/types'
import { es } from '@/i18n/es'
import { JsonTextarea } from './JsonTextarea'

const copy = es.app.apis.responseSection

export interface EndpointResponseTabProps {
  response: ResponseConfig
  onChange: (response: ResponseConfig) => void
  onDraftInvalidChange?: (invalid: boolean) => void
}

export function EndpointResponseTab({
  response,
  onChange,
  onDraftInvalidChange
}: EndpointResponseTabProps) {
  const [headerError, setHeaderError] = useState(false)

  const setHeadersError = (message: string | null) => {
    const invalid = message !== null
    setHeaderError(invalid)
    onDraftInvalidChange?.(invalid)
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
        <JsonTextarea
          label={copy.headersLabel}
          value={response.headers ?? {}}
          onChange={(value) =>
            onChange({
              ...response,
              headers: value as Record<string, string>
            })
          }
          onError={setHeadersError}
          rows={3}
        />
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
      {headerError ? (
        <p className="ap-form-error" role="alert">
          {copy.invalidJson} {copy.headersLabel}.
        </p>
      ) : null}
    </section>
  )
}
