import {
  DEMO_FORMAT_META,
  DEMO_FORMAT_ORDER,
  DEMO_NODES,
  createDemoData,
  formatDemoData,
  type DemoFormat,
  type DemoFormatResult,
  type DemoNodeId,
  type DemoValue
} from './hero-demo'

/**
 * Controlador de la demo interactiva del hero.
 * Sin dependencias de framework ni `innerHTML`: todo el contenido dinámico se
 * construye con nodos de texto y `textContent`.
 */

interface DemoCopy {
  copy: string
  copied: string
  copyError: string
  send: string
  sending: string
  resend: string
  tryWith: string
}

type DemoMode = 'file' | 'api'

interface HighlightToken {
  text: string
  cls: string | null
}

interface DemoState {
  nodeId: DemoNodeId
  data: DemoValue
  format: DemoFormat
  mode: DemoMode
  sent: boolean
  sending: boolean
  latencyMs: number
  result: DemoFormatResult | null
  copyTimer: number | null
  sendTimer: number | null
}

const FALLBACK_STATE: DemoState = {
  nodeId: 'api-config',
  data: createDemoData('api-config'),
  format: 'json',
  mode: 'file',
  sent: false,
  sending: false,
  latencyMs: 0,
  result: null,
  copyTimer: null,
  sendTimer: null
}

function isRecord(value: DemoValue): value is { [key: string]: DemoValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDemoNodeId(value: string): value is DemoNodeId {
  return Object.prototype.hasOwnProperty.call(DEMO_NODES, value)
}

function isDemoFormat(value: string): value is DemoFormat {
  return (DEMO_FORMAT_ORDER as readonly string[]).includes(value)
}

function parseNumber(raw: string): number {
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatBytes(text: string): string {
  const bytes = new TextEncoder().encode(text).length
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

function isKeyAfter(text: string, match: RegExpExecArray): boolean {
  return /^\s*:/.test(text.slice(match.index + match[0].length))
}

/* ─── Resaltado ligero (a nodos de texto, sin HTML) ── */
function tokenize(text: string, format: DemoFormat): HighlightToken[] {
  if (format === 'csv') {
    const newline = text.indexOf('\n')
    if (newline === -1) return [{ text, cls: 'key' }]
    return [
      { text: text.slice(0, newline), cls: 'key' },
      { text: text.slice(newline), cls: null }
    ]
  }

  let regex: RegExp
  if (format === 'xml') {
    regex = /(<\/?[A-Za-z_][\w.:-]*|\/?>)|("[^"]*")|([A-Za-z_][\w.:-]*(?=\s*=))/g
  } else if (format === 'toml') {
    regex =
      /(#[^\n]*)|("(?:[^"\\]|\\.)*")|(\b(?:true|false)\b)|(-?\b\d+(?:\.\d+)?\b)|(^\[\[?[^\]\n]+\]\]?)|(^[\w.-]+(?=\s*=))/gm
  } else if (format === 'ts') {
    regex =
      /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")|(\b(?:export|const|as|type|typeof|default|true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)|([{}[\],:])/g
  } else {
    regex = /("(?:[^"\\]|\\.)*")|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)|([{}[\],:])/g
  }

  const tokens: HighlightToken[] = []
  let lastIndex = 0

  for (let match = regex.exec(text); match !== null; match = regex.exec(text)) {
    if (match.index > lastIndex) {
      tokens.push({ text: text.slice(lastIndex, match.index), cls: null })
    }

    let cls: string | null = null
    if (format === 'xml') {
      if (match[1] !== undefined) cls = 'tag'
      else if (match[2] !== undefined) cls = 'string'
      else if (match[3] !== undefined) cls = 'key'
    } else if (format === 'toml') {
      if (match[1] !== undefined) cls = 'punct'
      else if (match[2] !== undefined) cls = 'string'
      else if (match[3] !== undefined) cls = 'boolean'
      else if (match[4] !== undefined) cls = 'number'
      else if (match[5] !== undefined) cls = 'tag'
      else if (match[6] !== undefined) cls = 'key'
    } else if (format === 'ts') {
      if (match[1] !== undefined) cls = 'punct'
      else if (match[2] !== undefined) cls = isKeyAfter(text, match) ? 'key' : 'string'
      else if (match[3] !== undefined) cls = 'boolean'
      else if (match[4] !== undefined) cls = 'number'
      else if (match[5] !== undefined) cls = 'punct'
    } else {
      if (match[1] !== undefined) cls = isKeyAfter(text, match) ? 'key' : 'string'
      else if (match[2] !== undefined) cls = 'boolean'
      else if (match[3] !== undefined) cls = 'number'
      else if (match[4] !== undefined) cls = 'punct'
    }

    tokens.push({ text: match[0], cls })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    tokens.push({ text: text.slice(lastIndex), cls: null })
  }
  return tokens
}

function renderTokens(codeEl: HTMLElement, text: string, format: DemoFormat): void {
  const fragment = document.createDocumentFragment()
  for (const token of tokenize(text, format)) {
    if (token.cls) {
      const span = document.createElement('span')
      span.className = `tok-${token.cls}`
      span.textContent = token.text
      fragment.append(span)
    } else {
      fragment.append(document.createTextNode(token.text))
    }
  }
  codeEl.replaceChildren(fragment)
}

function req<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector)
  if (!found) throw new Error(`Demo del hero: falta ${selector}`)
  return found
}

export function initHeroDemo(): void {
  const dialog = document.querySelector<HTMLDialogElement>('#demo-dialog')
  const copySource = document.getElementById('demo-copy')
  if (!dialog || !copySource) return

  let copy: DemoCopy
  try {
    copy = JSON.parse(copySource.textContent ?? '') as DemoCopy
  } catch {
    return
  }

  const state: DemoState = { ...FALLBACK_STATE, data: createDemoData(FALLBACK_STATE.nodeId) }

  try {
    setup(dialog, copy, state)
  } catch (error) {
    // La demo es progresiva: si algo del markup cambia, la landing sigue viva.
    if (import.meta.env.DEV) console.warn('Demo del hero no disponible', error)
  }
}

function setup(dialog: HTMLDialogElement, copy: DemoCopy, state: DemoState): void {
  const dotEl = req<HTMLElement>(dialog, '[data-demo-dot]')
  const titleEl = req<HTMLElement>(dialog, '#demo-title')
  const modeButtons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-demo-mode]'))
  const formatButtons = Array.from(
    dialog.querySelectorAll<HTMLButtonElement>('[data-demo-format-choice]')
  )
  const fieldsEl = req<HTMLElement>(dialog, '[data-demo-fields]')
  const filebarEl = req<HTMLElement>(dialog, '[data-demo-filebar]')
  const fileDotEl = req<HTMLElement>(dialog, '[data-demo-file-dot]')
  const filenameEl = req<HTMLElement>(dialog, '[data-demo-filename]')
  const sizeEl = req<HTMLElement>(dialog, '[data-demo-size]')
  const requestEl = req<HTMLElement>(dialog, '[data-demo-request]')
  const urlEl = req<HTMLElement>(dialog, '[data-demo-url]')
  const sendBtn = req<HTMLButtonElement>(dialog, '[data-demo-send]')
  const metaEl = req<HTMLElement>(dialog, '[data-demo-response-meta]')
  const timeEl = req<HTMLElement>(dialog, '[data-demo-time]')
  const typeEl = req<HTMLElement>(dialog, '[data-demo-type]')
  const errorEl = req<HTMLElement>(dialog, '[data-demo-error]')
  const errorMessageEl = req<HTMLElement>(dialog, '[data-demo-error-message]')
  const errorCodeEl = req<HTMLElement>(dialog, '[data-demo-error-code]')
  const tryBtn = req<HTMLButtonElement>(dialog, '[data-demo-try]')
  const warningEl = req<HTMLElement>(dialog, '[data-demo-warning]')
  const warningMessageEl = req<HTMLElement>(dialog, '[data-demo-warning-message]')
  const warningCodeEl = req<HTMLElement>(dialog, '[data-demo-warning-code]')
  const placeholderEl = req<HTMLElement>(dialog, '[data-demo-placeholder]')
  const codeWrapEl = req<HTMLElement>(dialog, '[data-demo-code-wrap]')
  const codeEl = req<HTMLElement>(dialog, '[data-demo-code]')
  const copiedEl = req<HTMLElement>(dialog, '[data-demo-copied]')
  const copyBtn = req<HTMLButtonElement>(dialog, '[data-demo-copy]')
  const closeBtn = req<HTMLButtonElement>(dialog, '[data-demo-close]')

  const clearTimers = (): void => {
    if (state.copyTimer !== null) {
      window.clearTimeout(state.copyTimer)
      state.copyTimer = null
    }
    if (state.sendTimer !== null) {
      window.clearTimeout(state.sendTimer)
      state.sendTimer = null
    }
  }

  const hideCopied = (): void => {
    copiedEl.hidden = true
    if (state.copyTimer !== null) {
      window.clearTimeout(state.copyTimer)
      state.copyTimer = null
    }
  }

  const showCopied = (message: string): void => {
    copiedEl.textContent = message
    copiedEl.hidden = false
    if (state.copyTimer !== null) window.clearTimeout(state.copyTimer)
    state.copyTimer = window.setTimeout(() => {
      copiedEl.hidden = true
      state.copyTimer = null
    }, 1800)
  }

  const renderHeader = (): void => {
    const meta = DEMO_NODES[state.nodeId]
    titleEl.textContent = meta.title
    dotEl.textContent = meta.icon
    dotEl.dataset.tint = meta.tint
  }

  const syncControls = (): void => {
    for (const button of modeButtons) {
      const active = button.dataset.demoMode === state.mode
      button.classList.toggle('is-active', active)
      button.setAttribute('aria-pressed', String(active))
    }
    for (const button of formatButtons) {
      const active = button.dataset.demoFormatChoice === state.format
      button.setAttribute('aria-pressed', String(active))
    }
  }

  const renderOutput = (): void => {
    const meta = DEMO_NODES[state.nodeId]
    const formatMeta = DEMO_FORMAT_META[state.format]
    const result = formatDemoData(state.data, state.format, { nodeName: meta.fileBase })
    state.result = result
    syncControls()

    const isApi = state.mode === 'api'
    filebarEl.hidden = isApi
    requestEl.hidden = !isApi
    placeholderEl.hidden = !isApi || state.sent
    metaEl.hidden = !isApi || !state.sent
    errorEl.hidden = true
    warningEl.hidden = true

    const showWarning = (warnings: { code: string; message: string }[]): void => {
      warningEl.hidden = false
      warningMessageEl.textContent = warnings.map((warning) => warning.message).join(' ')
      const codes: string[] = []
      for (const warning of warnings) {
        if (!codes.includes(warning.code)) codes.push(warning.code)
      }
      warningCodeEl.textContent = codes.join(' · ')
      warningCodeEl.hidden = codes.length === 0
    }

    const showError = (error: { code: string; message: string; hintNode?: DemoNodeId }): void => {
      errorEl.hidden = false
      errorMessageEl.textContent = error.message
      errorCodeEl.textContent = error.code
      if (error.hintNode) {
        tryBtn.hidden = false
        tryBtn.dataset.hintNode = error.hintNode
        tryBtn.textContent = `${copy.tryWith} ${DEMO_NODES[error.hintNode].title}`
      } else {
        tryBtn.hidden = true
        delete tryBtn.dataset.hintNode
      }
    }

    const showCode = (text: string): void => {
      codeWrapEl.hidden = false
      renderTokens(codeEl, text, state.format)
    }

    const hideCode = (): void => {
      codeWrapEl.hidden = true
      codeEl.replaceChildren()
    }

    if (!isApi) {
      filenameEl.textContent = `${meta.fileBase}.${DEMO_FORMAT_META[state.format].extension}`
      fileDotEl.dataset.format = state.format
      sendBtn.disabled = false
      sendBtn.textContent = copy.send
      if (result.ok) {
        sizeEl.textContent = formatBytes(result.text)
        showCode(result.text)
        if (result.warnings.length > 0) showWarning(result.warnings)
      } else {
        sizeEl.textContent = ''
        hideCode()
        showError(result.error)
      }
    } else {
      sizeEl.textContent = ''
      urlEl.textContent = meta.endpoint
      sendBtn.disabled = state.sending
      sendBtn.textContent = state.sending ? copy.sending : state.sent ? copy.resend : copy.send

      if (state.sent) {
        timeEl.textContent = `${state.latencyMs} ms`
        typeEl.textContent = result.ok ? `${formatMeta.mediaType}; charset=utf-8` : ''
        if (result.ok) {
          showCode(result.text)
          if (result.warnings.length > 0) showWarning(result.warnings)
        } else {
          hideCode()
          showError(result.error)
        }
      } else {
        timeEl.textContent = ''
        typeEl.textContent = ''
        hideCode()
      }
    }

    const canCopy = result.ok && (!isApi || state.sent)
    copyBtn.hidden = !canCopy
    if (!canCopy) hideCopied()
  }

  /* ─── Editor de campos ─────────────────────────── */
  const appendScalarRow = (key: string, value: DemoValue): void => {
    const row = document.createElement('label')
    row.className = 'demo-field'

    const keyEl = document.createElement('span')
    keyEl.className = 'demo-key'
    keyEl.textContent = key
    row.append(keyEl)

    if (typeof value === 'boolean') {
      const wrap = document.createElement('span')
      wrap.className = 'demo-switch-wrap'

      const input = document.createElement('input')
      input.type = 'checkbox'
      input.className = 'demo-switch'
      input.checked = value
      input.setAttribute('role', 'switch')
      input.dataset.fieldKey = key

      const label = document.createElement('span')
      label.className = 'demo-bool'
      label.textContent = value ? 'true' : 'false'

      wrap.append(input, label)
      row.append(wrap)
    } else {
      const input = document.createElement('input')
      input.className = 'demo-input'
      input.dataset.fieldKey = key
      if (typeof value === 'number') {
        input.type = 'number'
        input.step = 'any'
        input.value = String(value)
      } else {
        input.type = 'text'
        input.value = value === null ? '' : String(value)
      }
      row.append(input)
    }

    fieldsEl.append(row)
  }

  const appendTable = (rows: DemoValue[]): void => {
    const columns: string[] = []
    for (const row of rows) {
      if (!isRecord(row)) continue
      for (const key of Object.keys(row)) {
        if (!columns.includes(key)) columns.push(key)
      }
    }
    if (columns.length === 0) return

    const wrap = document.createElement('div')
    wrap.className = 'demo-table-wrap'

    const table = document.createElement('table')
    table.className = 'demo-table'

    const thead = document.createElement('thead')
    const headRow = document.createElement('tr')
    const corner = document.createElement('th')
    corner.scope = 'col'
    corner.textContent = '#'
    headRow.append(corner)
    for (const column of columns) {
      const th = document.createElement('th')
      th.scope = 'col'
      th.textContent = column
      headRow.append(th)
    }
    thead.append(headRow)
    table.append(thead)

    const tbody = document.createElement('tbody')
    rows.forEach((row, rowIndex) => {
      const tr = document.createElement('tr')
      const indexCell = document.createElement('td')
      indexCell.textContent = String(rowIndex)
      tr.append(indexCell)

      if (isRecord(row)) {
        for (const column of columns) {
          const cell = document.createElement('td')
          const value = row[column] ?? null
          const input = document.createElement('input')
          input.className = 'demo-input'
          input.type = typeof value === 'number' ? 'number' : 'text'
          input.value = value === null ? '' : String(value)
          input.setAttribute('aria-label', `${column} ${rowIndex}`)
          input.dataset.fieldRow = String(rowIndex)
          input.dataset.fieldCol = column
          cell.append(input)
          tr.append(cell)
        }
      }
      tbody.append(tr)
    })
    table.append(tbody)
    wrap.append(table)
    fieldsEl.append(wrap)
  }

  const renderFields = (): void => {
    fieldsEl.replaceChildren()
    const data = state.data
    if (Array.isArray(data)) {
      appendTable(data)
      return
    }
    if (isRecord(data)) {
      for (const [key, value] of Object.entries(data)) {
        appendScalarRow(key, value)
      }
    }
  }

  const onFieldsInput = (event: Event): void => {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return

    const { fieldKey, fieldRow, fieldCol } = target.dataset
    if (fieldKey !== undefined) {
      const data = state.data
      if (!isRecord(data)) return
      const current = data[fieldKey]
      if (typeof current === 'boolean') {
        data[fieldKey] = target.checked
        const label = target.closest('.demo-switch-wrap')?.querySelector('.demo-bool')
        if (label) label.textContent = target.checked ? 'true' : 'false'
      } else if (typeof current === 'number') {
        data[fieldKey] = parseNumber(target.value)
      } else {
        data[fieldKey] = target.value
      }
    } else if (fieldRow !== undefined && fieldCol !== undefined) {
      const data = state.data
      if (!Array.isArray(data)) return
      const row = data[Number(fieldRow)]
      if (!isRecord(row)) return
      const current = row[fieldCol]
      if (typeof current === 'boolean') row[fieldCol] = target.checked
      else if (typeof current === 'number') row[fieldCol] = parseNumber(target.value)
      else row[fieldCol] = target.value
    } else {
      return
    }

    state.sent = false
    renderOutput()
  }

  /* ─── Acciones ─────────────────────────────────── */
  const switchNode = (nodeId: DemoNodeId): void => {
    state.nodeId = nodeId
    state.data = createDemoData(nodeId)
    state.sent = false
    state.sending = false
    if (state.sendTimer !== null) {
      window.clearTimeout(state.sendTimer)
      state.sendTimer = null
    }
    hideCopied()
    renderHeader()
    renderFields()
    renderOutput()
  }

  const openDemo = (nodeId: DemoNodeId, format?: DemoFormat): void => {
    clearTimers()
    state.sending = false
    state.mode = 'file'
    state.format = format ?? 'json'
    state.sent = false
    hideCopied()
    switchNode(nodeId)
    if (!dialog.open) dialog.showModal()
  }

  const setMode = (mode: DemoMode): void => {
    if (state.mode === mode) return
    state.mode = mode
    state.sent = false
    state.sending = false
    if (state.sendTimer !== null) {
      window.clearTimeout(state.sendTimer)
      state.sendTimer = null
    }
    hideCopied()
    renderOutput()
  }

  const setFormat = (format: DemoFormat): void => {
    if (state.format === format) return
    state.format = format
    state.sent = false
    state.sending = false
    if (state.sendTimer !== null) {
      window.clearTimeout(state.sendTimer)
      state.sendTimer = null
    }
    hideCopied()
    renderOutput()
  }

  const sendRequest = (): void => {
    if (state.sending) return
    state.sending = true
    state.sent = false
    hideCopied()
    renderOutput()
    const latencyMs = 16 + Math.floor(Math.random() * 18)
    state.sendTimer = window.setTimeout(() => {
      state.sendTimer = null
      state.sending = false
      state.sent = true
      state.latencyMs = latencyMs
      renderOutput()
    }, 480)
  }

  const handleCopy = async (): Promise<void> => {
    const result = state.result
    if (!result || !result.ok) return
    if (!navigator.clipboard) {
      showCopied(copy.copyError)
      return
    }
    try {
      await navigator.clipboard.writeText(result.text)
      showCopied(copy.copied)
    } catch {
      showCopied(copy.copyError)
    }
  }

  /* ─── Eventos ──────────────────────────────────── */
  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const mode = button.dataset.demoMode
      if (mode === 'file' || mode === 'api') setMode(mode)
    })
  })

  formatButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const format = button.dataset.demoFormatChoice
      if (format && isDemoFormat(format)) setFormat(format)
    })
  })

  fieldsEl.addEventListener('input', onFieldsInput)
  sendBtn.addEventListener('click', sendRequest)
  copyBtn.addEventListener('click', () => {
    void handleCopy()
  })
  closeBtn.addEventListener('click', () => dialog.close())

  tryBtn.addEventListener('click', () => {
    const hint = tryBtn.dataset.hintNode
    if (hint && isDemoNodeId(hint)) switchNode(hint)
  })

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })

  dialog.addEventListener('close', () => {
    if (state.sendTimer !== null) {
      window.clearTimeout(state.sendTimer)
      state.sendTimer = null
    }
    state.sending = false
    hideCopied()
  })

  document.addEventListener('click', (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const trigger = target.closest<HTMLElement>('[data-demo-node]')
    if (!trigger) return
    const nodeId = trigger.dataset.demoNode
    if (!nodeId || !isDemoNodeId(nodeId)) return
    const formatValue = trigger.dataset.demoFormat
    const format = formatValue && isDemoFormat(formatValue) ? formatValue : undefined
    openDemo(nodeId, format)
  })
}
