import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { AlertTriangle, ArrowLeft, Clock, HardDrive, Sparkles } from 'lucide-react'
import { formatPath } from '@/domain/node/path'
import { serializeFormat } from '@/domain/formats'
import type { NodeDocument } from '@/domain/node/types'
import { es } from '@/i18n/es'
import { formatDateTime } from '@/lib/format'
import { formatBytes, utf8ByteLength } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'
import { ScreenPlaceholder } from './ScreenPlaceholder'

const copy = es.app.workspace.node

export function NodeEditorScreen() {
  const { id } = useParams<{ id: string }>()
  const loadNode = useWorkspaceStore((state) => state.loadNode)
  const [node, setNode] = useState<NodeDocument | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setNode(undefined)
    setError(null)
    if (!id) {
      setNode(null)
      return
    }
    void loadNode(id).then((result) => {
      if (cancelled) return
      if (result.ok) setNode(result.value)
      else {
        setNode(null)
        setError(result.code)
      }
    })
    return () => {
      cancelled = true
    }
  }, [id, loadNode])

  const preview = useMemo(() => {
    if (!node) return null
    return serializeFormat(node.format, node.data, { nodeName: node.name })
  }, [node])

  if (node === undefined) {
    return (
      <div className="ws-page">
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </p>
      </div>
    )
  }

  if (node === null) {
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

  const sizeBytes = preview?.ok ? utf8ByteLength(preview.text) : 0
  const formatLabel = es.common.formats[node.format]

  return (
    <div className="ws-page">
      <div className="ws-editor-top">
        <Link to="/app/nodos" className="ws-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          {copy.back}
        </Link>
      </div>

      <header className="ws-editor-head">
        <div>
          <span className="ws-format-pill" data-format={node.format}>
            <span className="ws-format-dot" aria-hidden="true" />
            {formatLabel}
          </span>
          <h1>{node.name}</h1>
          <div className="ws-editor-meta">
            <span className="ws-meta-item">
              <Clock size={13} aria-hidden="true" />
              {copy.updated}:{' '}
              <time dateTime={node.updatedAt}>{formatDateTime(node.updatedAt)}</time>
            </span>
            {preview?.ok ? (
              <span className="ws-meta-item">
                <HardDrive size={13} aria-hidden="true" />
                {copy.size}: {formatBytes(sizeBytes)}
              </span>
            ) : null}
          </div>
        </div>
        <span className="app-coming-soon">{copy.comingSoon}</span>
      </header>

      {error ? (
        <div className="ws-error-banner" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{es.app.workspace.create.genericError}</span>
        </div>
      ) : null}

      <div className="ws-info-banner">
        <Sparkles size={16} aria-hidden="true" />
        <span>{copy.previewHint}</span>
      </div>

      <section className="ws-preview-card" aria-labelledby="ws-preview-title">
        <header className="ws-preview-head">
          <h2 id="ws-preview-title">{copy.previewTitle}</h2>
          <span className="ws-preview-file">
            <span className="ws-format-dot" data-format={node.format} aria-hidden="true" />
            {node.name}.{node.format}
          </span>
        </header>

        {preview?.ok ? (
          <>
            {preview.warnings.length > 0 ? (
              <ul className="ws-warning-list">
                {preview.warnings.map((warning, index) => (
                  <li key={`${warning.code}-${index}`} className="ws-warning">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>
                      {warning.message}
                      {warning.path && warning.path.length > 0 ? (
                        <code> ({formatPath(warning.path)})</code>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <pre className="ws-code-preview" tabIndex={0}>
              <code>{preview.text.length > 0 ? preview.text : copy.emptyPreview}</code>
            </pre>
          </>
        ) : (
          <div className="ws-error-banner" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>{preview?.error.code}</strong>
              <p>{preview?.error.message}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
