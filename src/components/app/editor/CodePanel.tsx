import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Code2, X } from 'lucide-react'
import type { Extension } from '@codemirror/state'
import { Button } from '@/components/ui/Button'
import { parseFormat, serializeFormat } from '@/domain/formats'
import { formatPath } from '@/domain/node/path'
import type { FormatId, Path } from '@/domain/node/types'
import { es } from '@/i18n/es'
import { useEditorStore } from '@/stores/editor'

interface CodePanelProps {
  onApplied: () => void
}

interface CmKit {
  basicSetup: Extension
  EditorView: typeof import('@codemirror/view').EditorView
  EditorState: typeof import('@codemirror/state').EditorState
  oneDark: Extension
  json: typeof import('@codemirror/lang-json').json
  xml: typeof import('@codemirror/lang-xml').xml
  javascript: typeof import('@codemirror/lang-javascript').javascript
}

let cmKitPromise: Promise<CmKit> | null = null

function loadCmKit(): Promise<CmKit> {
  if (!cmKitPromise) {
    cmKitPromise = Promise.all([
      import('codemirror'),
      import('@codemirror/view'),
      import('@codemirror/state'),
      import('@codemirror/theme-one-dark'),
      import('@codemirror/lang-json'),
      import('@codemirror/lang-xml'),
      import('@codemirror/lang-javascript')
    ]).then(([cm, view, state, oneDark, json, xml, javascript]) => ({
      basicSetup: cm.basicSetup,
      EditorView: view.EditorView,
      EditorState: state.EditorState,
      oneDark: oneDark.oneDark,
      json: json.json,
      xml: xml.xml,
      javascript: javascript.javascript
    }))
  }
  return cmKitPromise
}

function languageExtension(kit: CmKit, format: FormatId): Extension {
  if (format === 'json') return kit.json()
  if (format === 'xml') return kit.xml()
  if (format === 'ts') return kit.javascript({ typescript: true })
  return []
}

interface CodeError {
  code?: string
  message: string
  path?: Path
}

const copy = es.app.editor.code

export function CodePanel({ onApplied }: CodePanelProps) {
  const node = useEditorStore((state) => state.node)
  const updateData = useEditorStore((state) => state.updateData)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<CodeError | null>(null)
  const [loading, setLoading] = useState(true)

  const hostRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<import('@codemirror/view').EditorView | null>(null)
  const draftRef = useRef(draft)
  const editingRef = useRef(editing)
  draftRef.current = draft
  editingRef.current = editing

  const preview = useMemo(() => {
    if (!node) return null
    return serializeFormat(node.format, node.data, { nodeName: node.name })
  }, [node])

  const previewOk = Boolean(preview?.ok)
  const previewText = preview?.ok ? preview.text : ''
  const previewTextRef = useRef(previewText)
  previewTextRef.current = previewText

  // Crea/destruye CodeMirror al cambiar de formato, de nodo o de modo.
  useEffect(() => {
    if (!node || !previewOk) {
      viewRef.current?.destroy()
      viewRef.current = null
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    void loadCmKit()
      .then((kit) => {
        if (cancelled || !hostRef.current) return
        viewRef.current?.destroy()

        const isEditing = editingRef.current
        const state = kit.EditorState.create({
          doc: isEditing ? draftRef.current : previewTextRef.current,
          extensions: [
            kit.basicSetup,
            kit.oneDark,
            languageExtension(kit, node.format),
            kit.EditorState.readOnly.of(!isEditing),
            kit.EditorView.editable.of(isEditing),
            kit.EditorView.contentAttributes.of({ 'aria-label': copy.ariaLabel }),
            kit.EditorView.updateListener.of((update) => {
              if (update.docChanged && editingRef.current) {
                const value = update.state.doc.toString()
                draftRef.current = value
                setDraft(value)
                setError(null)
              }
            })
          ]
        })

        viewRef.current = new kit.EditorView({ state, parent: hostRef.current })
        setLoading(false)
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      viewRef.current?.destroy()
      viewRef.current = null
    }
  }, [node?.id, node?.format, previewOk, editing])

  // En solo lectura mantiene el documento sincronizado con el árbol.
  useEffect(() => {
    if (editing || !viewRef.current) return
    const current = viewRef.current.state.doc.toString()
    if (current !== previewText) {
      viewRef.current.dispatch({
        changes: { from: 0, to: current.length, insert: previewText }
      })
    }
  }, [previewText, editing])

  if (!node || !preview) return null

  const startEditing = () => {
    if (!preview.ok) return
    draftRef.current = preview.text
    setDraft(preview.text)
    setError(null)
    setEditing(true)
  }

  const cancelEditing = () => {
    setError(null)
    draftRef.current = previewTextRef.current
    setDraft(previewTextRef.current)
    setEditing(false)
  }

  const apply = () => {
    const parsed = parseFormat(node.format, draftRef.current)
    if (!parsed.ok) {
      setError({ code: parsed.error.code, message: parsed.error.message, path: parsed.error.path })
      return
    }
    setError(null)
    setEditing(false)
    updateData(parsed.data)
    onApplied()
  }

  return (
    <div className="ct-code-panel">
      <div className="ct-code-toolbar">
        <p className="ct-code-hint">{editing ? copy.editingHint : copy.readOnlyHint}</p>
        <div className="ct-code-actions">
          {editing ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={<X size={14} aria-hidden="true" />}
                onClick={cancelEditing}
              >
                {copy.cancel}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Check size={14} aria-hidden="true" />}
                onClick={apply}
              >
                {copy.apply}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={<Code2 size={14} aria-hidden="true" />}
              onClick={startEditing}
              disabled={!preview.ok}
            >
              {copy.edit}
            </Button>
          )}
        </div>
      </div>

      {!preview.ok ? (
        <div className="ws-error-banner ct-code-notice" role="alert">
          <div>
            <strong>{es.app.editor.side.errorTitle}</strong>
            <p>{copy.notRepresentable}</p>
            <p>
              <code>{preview.error.code}</code> · {preview.error.message}
            </p>
          </div>
        </div>
      ) : (
        <div className={`ct-code-editor${editing ? ' is-editing' : ''}`}>
          <div ref={hostRef} className="ct-code-host" />
          {loading ? (
            <div className="ct-code-loading" aria-live="polite">
              {copy.loading}
            </div>
          ) : null}
        </div>
      )}

      {error ? (
        <div className="ct-code-error ws-error-banner" role="alert">
          <div>
            <strong>{copy.invalid}</strong>
            <p>{error.message}</p>
            {error.path && error.path.length > 0 ? (
              <p>
                {copy.invalid}: <code>{formatPath(error.path)}</code>
              </p>
            ) : null}
            {error.code ? <code>{error.code}</code> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
