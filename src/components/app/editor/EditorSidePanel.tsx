import { AlertTriangle, Check } from 'lucide-react'
import type { SerializeResult } from '@/domain/formats'
import { localizeMessage, localizeWarning } from '@/i18n/translate'
import { formatPath } from '@/domain/node/path'
import type { NodeDocument } from '@/domain/node/types'
import { es } from '@/i18n/app-es'

interface EditorSidePanelProps {
  node: NodeDocument
  preview: SerializeResult | null
}

const copy = es.app.editor.side

export function EditorSidePanel({ node, preview }: EditorSidePanelProps) {
  return (
    <div className="editor-side-content">
      <section aria-labelledby="editor-side-preview">
        <div className="editor-side-head">
          <h2 id="editor-side-preview">{copy.previewTitle}</h2>
          <span className="ws-format-pill" data-format={node.format}>
            <span className="ws-format-dot" data-format={node.format} aria-hidden="true" />
            {es.common.formats[node.format]}
          </span>
        </div>
        {preview?.ok ? (
          <pre className="ws-code-preview editor-side-preview" tabIndex={0}>
            <code>
              {preview.text.length > 0 ? preview.text : es.app.workspace.node.emptyPreview}
            </code>
          </pre>
        ) : (
          <div className="ws-error-banner" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>{copy.errorTitle}</strong>
              <p>{preview ? localizeMessage(preview.error.message) : null}</p>
              {preview?.error.code ? <code>{preview.error.code}</code> : null}
            </div>
          </div>
        )}
        <p className="editor-side-note">{copy.readOnly}</p>
      </section>

      <section aria-labelledby="editor-side-problems">
        <div className="editor-side-head">
          <h2 id="editor-side-problems">{copy.problemsTitle}</h2>
          {preview?.ok && preview.warnings.length > 0 ? (
            <span className="ui-badge ui-badge--warning">{preview.warnings.length}</span>
          ) : null}
        </div>
        {!preview ? null : !preview.ok ? (
          <ul className="ws-warning-list">
            <li className="ws-warning">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>
                {localizeMessage(preview.error.message)} <code>({preview.error.code})</code>
              </span>
            </li>
          </ul>
        ) : preview.warnings.length === 0 ? (
          <p className="editor-side-ok">
            <Check size={15} aria-hidden="true" />
            {copy.noProblems}
          </p>
        ) : (
          <>
            <p className="editor-side-note">{copy.warningsHint}</p>
            <ul className="ws-warning-list">
              {preview.warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`} className="ws-warning">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>
                    {localizeWarning(warning)}
                    {warning.path && warning.path.length > 0 ? (
                      <code> ({formatPath(warning.path)})</code>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
