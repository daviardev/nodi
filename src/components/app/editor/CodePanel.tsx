import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Code2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { parseFormat, serializeFormat } from '@/domain/formats'
import { formatPath } from '@/domain/node/path'
import type { Path } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { loadMonaco, monacoLanguageFor, monacoThemeName } from '@/lib/monaco'
import { useEditorStore } from '@/stores/editor'
import { useWorkspaceStore } from '@/stores/workspace'

interface CodePanelProps {
  onApplied: () => void
}

interface CodeError {
  code?: string
  message: string
  path?: Path
}

type MonacoModule = typeof import('monaco-editor/editor/editor.api')
type MonacoEditor = import('monaco-editor').editor.IStandaloneCodeEditor

const copy = es.app.editor.code

export function CodePanel({ onApplied }: CodePanelProps) {
  const node = useEditorStore((state) => state.node)
  const updateData = useEditorStore((state) => state.updateData)
  const resolvedTheme = useWorkspaceStore((state) => state.resolvedTheme)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<CodeError | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [monaco, setMonaco] = useState<MonacoModule | null>(null)

  const hostRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<MonacoEditor | null>(null)
  const draftRef = useRef(draft)
  const editingRef = useRef(editing)
  const themeRef = useRef(resolvedTheme)
  draftRef.current = draft
  editingRef.current = editing
  themeRef.current = resolvedTheme

  const preview = useMemo(() => {
    if (!node) return null
    return serializeFormat(node.format, node.data, { nodeName: node.name })
  }, [node])

  const previewOk = Boolean(preview?.ok)
  const previewText = preview?.ok ? preview.text : ''
  const previewTextRef = useRef(previewText)
  previewTextRef.current = previewText

  // Carga diferida de Monaco (solo al abrir la vista Código).
  useEffect(() => {
    if (!previewOk) return
    let cancelled = false
    setLoading(true)
    setLoadFailed(false)
    void loadMonaco()
      .then((api) => {
        if (cancelled) return
        setMonaco(api)
      })
      .catch(() => {
        if (cancelled) return
        setLoading(false)
        setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [previewOk])

  // Crea el editor cuando Monaco está listo o cambia el nodo.
  useEffect(() => {
    if (!monaco || !node || !previewOk || !hostRef.current) return
    const editor = monaco.editor.create(hostRef.current, {
      value: editingRef.current ? draftRef.current : previewTextRef.current,
      language: monacoLanguageFor(node.format),
      theme: monacoThemeName(themeRef.current),
      automaticLayout: true,
      readOnly: !editingRef.current,
      domReadOnly: !editingRef.current,
      ariaLabel: copy.ariaLabel,
      fontFamily: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
      fontSize: 13,
      lineHeight: 21,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      padding: { top: 14, bottom: 14 },
      renderLineHighlight: 'all',
      lineNumbersMinChars: 3,
      glyphMargin: false,
      folding: true,
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, useShadows: false },
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      smoothScrolling: true,
      wordWrap: 'on',
      wrappingIndent: 'indent',
      tabSize: 2,
      fixedOverflowWidgets: true,
      editContext: false,
      autoClosingBrackets: 'never',
      autoClosingQuotes: 'never',
      autoSurround: 'never'
    })
    editorRef.current = editor
    const subscription = editor.onDidChangeModelContent(() => {
      if (!editingRef.current) return
      const value = editor.getValue()
      draftRef.current = value
      setDraft(value)
      setError(null)
    })
    setLoading(false)
    setLoadFailed(false)
    return () => {
      subscription.dispose()
      editor.dispose()
      editorRef.current = null
    }
  }, [monaco, node?.id, previewOk])

  // Cambio de formato sin recrear el editor.
  useEffect(() => {
    const editor = editorRef.current
    const model = editor?.getModel()
    if (!monaco || !model || !node) return
    monaco.editor.setModelLanguage(model, monacoLanguageFor(node.format))
  }, [monaco, node])

  // Tema claro/oscuro de marca del workspace.
  useEffect(() => {
    if (!monaco) return
    monaco.editor.setTheme(monacoThemeName(resolvedTheme))
  }, [monaco, resolvedTheme])

  // Sincroniza el documento de solo lectura con el árbol.
  useEffect(() => {
    if (editing) return
    const editor = editorRef.current
    if (!editor) return
    if (editor.getValue() !== previewText) editor.setValue(previewText)
  }, [previewText, editing, monaco])

  // Entrar/salir del modo edición.
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    editor.updateOptions({ readOnly: !editing, domReadOnly: !editing })
    if (editing) {
      if (editor.getValue() !== draftRef.current) editor.setValue(draftRef.current)
      if (!editor.hasTextFocus()) editor.focus()
    } else if (editor.getValue() !== previewTextRef.current) {
      editor.setValue(previewTextRef.current)
    }
  }, [editing, monaco])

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
              <code>{preview.error.code}</code> · {localizeMessage(preview.error.message)}
            </p>
          </div>
        </div>
      ) : (
        <div className={`ct-code-editor${editing ? ' is-editing' : ''}`}>
          <div className="ct-code-brand-strip" aria-hidden="true" />
          <div ref={hostRef} className="ct-code-host" />
          {loading && !loadFailed ? (
            <div className="ct-code-loading" aria-live="polite">
              {copy.loading}
            </div>
          ) : null}
          {loadFailed ? (
            <div className="ct-code-loading" role="alert">
              {copy.loadError}
            </div>
          ) : null}
        </div>
      )}

      {error ? (
        <div className="ct-code-error ws-error-banner" role="alert">
          <div>
            <strong>{copy.invalid}</strong>
            <p>{localizeMessage(error.message)}</p>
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
