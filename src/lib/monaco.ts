import { ensureStylesheet } from '@/lib/ensure-stylesheet'
import type { ResolvedTheme } from '@/lib/theme'
import type { FormatId } from '@/domain/node/types'

type MonacoModule = typeof import('monaco-editor/editor/editor.api')
type WorkerConstructor = new () => Worker

let monacoPromise: Promise<MonacoModule> | null = null

export function monacoThemeName(theme: ResolvedTheme): string {
  return theme === 'dark' ? 'nodi-dark' : 'nodi-light'
}

export function monacoLanguageFor(format: FormatId): string {
  if (format === 'json') return 'json'
  if (format === 'xml') return 'xml'
  if (format === 'ts') return 'typescript'
  return 'plaintext'
}

function defineThemes(monaco: MonacoModule): void {
  monaco.editor.defineTheme('nodi-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: '1B1C2B', background: 'FCFCFF' },
      { token: 'comment', foreground: '7B7F98', fontStyle: 'italic' },
      { token: 'keyword', foreground: '5B4FE8' },
      { token: 'keyword.json', foreground: '8B5CF6' },
      { token: 'keyword.flow', foreground: '5B4FE8' },
      { token: 'operator', foreground: '5B4FE8' },
      { token: 'string', foreground: '147A52' },
      { token: 'string.key.json', foreground: '5B4FE8' },
      { token: 'string.value.json', foreground: '147A52' },
      { token: 'string.attribute-value.xml', foreground: '147A52' },
      { token: 'attribute.name', foreground: '5B4FE8' },
      { token: 'attribute.name.xml', foreground: '5B4FE8' },
      { token: 'attribute.value', foreground: '147A52' },
      { token: 'attribute.value.xml', foreground: '147A52' },
      { token: 'number', foreground: 'C2621A' },
      { token: 'number.json', foreground: 'C2621A' },
      { token: 'type', foreground: '0E7490' },
      { token: 'type.identifier', foreground: '0E7490' },
      { token: 'tag', foreground: '0E7490' },
      { token: 'tag.xml', foreground: '0E7490' },
      { token: 'metatag', foreground: '0E7490' },
      { token: 'delimiter', foreground: '6B6E85' },
      { token: 'delimiter.html', foreground: '6B6E85' },
      { token: 'delimiter.xml', foreground: '6B6E85' },
      { token: 'identifier', foreground: '1B1C2B' },
      { token: 'variable', foreground: '1B1C2B' }
    ],
    colors: {
      'editor.background': '#FCFCFF',
      'editor.foreground': '#1B1C2B',
      'editorGutter.background': '#F8F8FE',
      'editorLineNumber.foreground': '#9CA0B8',
      'editorLineNumber.activeForeground': '#5B4FE8',
      'editor.lineHighlightBackground': '#F4F4FD',
      'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': '#D9D6FF',
      'editor.inactiveSelectionBackground': '#ECEBFF',
      'editorCursor.foreground': '#5B4FE8',
      'editorIndentGuide.background1': '#ECECF6',
      'editorIndentGuide.activeBackground1': '#C9C5F5',
      'editorWidget.background': '#FFFFFF',
      'editorWidget.border': '#E4E5F2',
      'editorSuggestWidget.background': '#FFFFFF',
      'editorSuggestWidget.border': '#E4E5F2',
      'editorSuggestWidget.selectedBackground': '#EEF0FF',
      'editorBracketMatch.background': '#EEF0FF',
      'editorBracketMatch.border': '#B9B2FF',
      'scrollbarSlider.background': '#D9DAEA99',
      'scrollbarSlider.hoverBackground': '#C5C7DE',
      'scrollbarSlider.activeBackground': '#A9A1FF',
      'editorError.foreground': '#DC2626'
    }
  })

  monaco.editor.defineTheme('nodi-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'E8E9F5', background: '12131D' },
      { token: 'comment', foreground: '8589A6', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'A9A1FF' },
      { token: 'keyword.json', foreground: 'C4B5FD' },
      { token: 'keyword.flow', foreground: 'A9A1FF' },
      { token: 'operator', foreground: 'A9A1FF' },
      { token: 'string', foreground: '5EE0A6' },
      { token: 'string.key.json', foreground: 'A9A1FF' },
      { token: 'string.value.json', foreground: '5EE0A6' },
      { token: 'string.attribute-value.xml', foreground: '5EE0A6' },
      { token: 'attribute.name', foreground: 'A9A1FF' },
      { token: 'attribute.name.xml', foreground: 'A9A1FF' },
      { token: 'attribute.value', foreground: '5EE0A6' },
      { token: 'attribute.value.xml', foreground: '5EE0A6' },
      { token: 'number', foreground: 'FFB37A' },
      { token: 'number.json', foreground: 'FFB37A' },
      { token: 'type', foreground: '67E8F9' },
      { token: 'type.identifier', foreground: '67E8F9' },
      { token: 'tag', foreground: '67E8F9' },
      { token: 'tag.xml', foreground: '67E8F9' },
      { token: 'metatag', foreground: '67E8F9' },
      { token: 'delimiter', foreground: 'A6A9C2' },
      { token: 'delimiter.html', foreground: 'A6A9C2' },
      { token: 'delimiter.xml', foreground: 'A6A9C2' },
      { token: 'identifier', foreground: 'E8E9F5' },
      { token: 'variable', foreground: 'E8E9F5' }
    ],
    colors: {
      'editor.background': '#12131D',
      'editor.foreground': '#E8E9F5',
      'editorGutter.background': '#101119',
      'editorLineNumber.foreground': '#6E7292',
      'editorLineNumber.activeForeground': '#C4B5FD',
      'editor.lineHighlightBackground': '#1B1D2B',
      'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': '#3B3585',
      'editor.inactiveSelectionBackground': '#2A2850',
      'editorCursor.foreground': '#9C94FF',
      'editorIndentGuide.background1': '#242638',
      'editorIndentGuide.activeBackground1': '#4A4780',
      'editorWidget.background': '#181922',
      'editorWidget.border': '#2C2E44',
      'editorSuggestWidget.background': '#181922',
      'editorSuggestWidget.border': '#2C2E44',
      'editorSuggestWidget.selectedBackground': '#262844',
      'editorBracketMatch.background': '#262844',
      'editorBracketMatch.border': '#6B63D9',
      'scrollbarSlider.background': '#3A3C5566',
      'scrollbarSlider.hoverBackground': '#4A4D6E',
      'scrollbarSlider.activeBackground': '#7C70FF',
      'editorError.foreground': '#FF8A8A'
    }
  })
}

/** Carga diferida de Monaco con workers locales (sin CDN) y temas de marca. */
export function loadMonaco(): Promise<MonacoModule> {
  if (!monacoPromise) {
    monacoPromise = (async () => {
      const [, monaco, editorWorker, jsonWorker, tsWorker] = await Promise.all([
        ensureStylesheet('/monaco/editor.main.css'),
        import('monaco-editor/editor/editor.api'),
        import('monaco-editor/editor/editor.worker?worker'),
        import('monaco-editor/language/json/json.worker?worker'),
        import('monaco-editor/language/typescript/ts.worker?worker'),
        import('monaco-editor/editor/browser/coreCommands'),
        import('monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching'),
        import('monaco-editor/editor/contrib/caretOperations/browser/caretOperations'),
        import('monaco-editor/editor/contrib/clipboard/browser/clipboard'),
        import('monaco-editor/editor/contrib/comment/browser/comment'),
        import('monaco-editor/editor/contrib/contextmenu/browser/contextmenu'),
        import('monaco-editor/editor/contrib/cursorUndo/browser/cursorUndo'),
        import('monaco-editor/editor/contrib/find/browser/findController'),
        import('monaco-editor/features/find/register'),
        import('monaco-editor/editor/contrib/folding/browser/folding'),
        import('monaco-editor/editor/contrib/hover/browser/hoverContribution'),
        import('monaco-editor/editor/contrib/indentation/browser/indentation'),
        import('monaco-editor/editor/contrib/lineSelection/browser/lineSelection'),
        import('monaco-editor/editor/contrib/linesOperations/browser/linesOperations'),
        import('monaco-editor/editor/contrib/multicursor/browser/multicursor'),
        import('monaco-editor/editor/contrib/readOnlyMessage/browser/contribution'),
        import('monaco-editor/editor/contrib/smartSelect/browser/smartSelect'),
        import('monaco-editor/editor/contrib/tokenization/browser/tokenization'),
        import('monaco-editor/editor/contrib/wordOperations/browser/wordOperations'),
        import('monaco-editor/languages/definitions/xml/register'),
        import('monaco-editor/languages/features/json/register'),
        import('monaco-editor/languages/features/typescript/register')
      ])
      ;(
        globalThis as unknown as {
          MonacoEnvironment: {
            getWorker: (workerId: string, label: string) => Worker
          }
        }
      ).MonacoEnvironment = {
        getWorker(_workerId, label) {
          if (label === 'json') return new (jsonWorker.default as WorkerConstructor)()
          if (label === 'typescript' || label === 'javascript') {
            return new (tsWorker.default as WorkerConstructor)()
          }
          return new (editorWorker.default as WorkerConstructor)()
        }
      }
      defineThemes(monaco)
      return monaco
    })().catch((error) => {
      monacoPromise = null
      throw error
    })
  }
  return monacoPromise
}
