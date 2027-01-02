interface PlaygroundScenario {
  method: string
  url: string
  status: string
  time: number
  size: string
  local: boolean
  body: unknown
}

interface TourApiScenario {
  key: string
  method: string
  path: string
  steps: Array<{ type: string; label: string }>
  trace: Array<{ name: string; ok: boolean; ms: number }>
  status: string
  duration: number
  body: unknown
}

interface GithubDiffLine {
  kind: 'context' | 'del' | 'add' | string
  text: string
}

interface GithubFile {
  id: string
  path: string
  name: string
  preview: string
  diff: GithubDiffLine[]
}

type Locale = 'es' | 'en'
type LocalizedText = Record<Locale, string>

interface TourData {
  home: {
    samples: Array<{ name: string; format: string; size: number }>
    usedStart: number
    limit: number
    messages: {
      created: string
      limit: string
      backup: string
      reset: string
      changes: string
      changesDue: string
      changesNone: string
    }
  }
  nodes: {
    messages: {
      selected: string
      exported: string
      selectOne: string
      imported: string
      deleted: string
      deleteNone: string
      undone: string
    }
  }
  editor: {
    messages: {
      rowAdded: string
      rowRemoved: string
      removeRowLabel: string
      formatWarning: string
    }
  }
  templates: {
    messages: { duplicated: string; deleted: string; customEmpty: string }
  }
  playground: {
    scenarios: Record<string, PlaygroundScenario>
    messages: { sending: string; converted: string; saved: string; historyMeta: string }
  }
  apis: {
    scenarios: TourApiScenario[]
    messages: { ms: string; playTrace: string; playingTrace: string; copied: string }
  }
  settings: {
    messages: {
      backup: string
      diagnostics: string
      project: string
      history: string
      clear: string
    }
    labels: {
      options: Record<string, LocalizedText>
      summary: LocalizedText
      motion: { reduced: LocalizedText; full: LocalizedText }
    }
  }
  github: {
    files: GithubFile[]
    messages: {
      opened: string
      committed: string
      conflictMessage: string
      commitMessageTemplate: string
    }
  }
}

function query<T extends Element>(root: ParentNode, selector: string): T | null {
  return root.querySelector<T>(selector)
}

function queryAll<T extends Element>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector))
}

function formatDecimal(value: number): string {
  return value.toFixed(1).replace('.', ',')
}

function setFeedback(element: HTMLElement | null, text: string): void {
  if (!element) return
  element.textContent = text
  element.hidden = false
}

function initTabs(root: HTMLElement): (id: string, focus?: boolean) => void {
  const tabs = queryAll<HTMLButtonElement>(root, '[data-tour-tab]')
  const panels = queryAll<HTMLElement>(root, '[data-tour-panel]')
  const progressText = query<HTMLElement>(root, '[data-tour-progress-text]')
  const progressBar = query<HTMLElement>(root, '[data-tour-progress-bar]')
  const progressFill = query<HTMLElement>(root, '[data-tour-progress-fill]')
  const currentLabel = query<HTMLElement>(root, '[data-tour-current]')
  const doneLabel = query<HTMLElement>(root, '[data-tour-done]')
  const prevBtn = query<HTMLButtonElement>(root, '[data-tour-prev]')
  const nextBtn = query<HTMLButtonElement>(root, '[data-tour-next]')
  if (tabs.length === 0 || panels.length === 0) return () => undefined

  const total = tabs.length
  const visited = new Set<string>()
  const labels = tabs.map(
    (tab) => query<HTMLElement>(tab, '.lp-tour-tab-title')?.textContent?.trim() ?? ''
  )
  const visitedTemplate = progressText?.dataset.template ?? '{visited} de {total}'
  const currentTemplate = currentLabel?.dataset.template ?? '{label}'
  const nextTemplate = nextBtn?.dataset.nextTemplate ?? 'Siguiente'
  const doneText = doneLabel?.textContent?.trim() ?? ''
  const nextDoneLabel = nextBtn?.dataset.doneLabel ?? ''
  let activeId = tabs[0].dataset.tourTab ?? 'home'

  const renderProgress = (): void => {
    const count = visited.size
    if (progressText) {
      progressText.textContent = visitedTemplate
        .replace('{visited}', String(count))
        .replace('{total}', String(total))
    }
    if (progressFill) progressFill.style.width = `${(count / total) * 100}%`
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(count))
    if (doneLabel) doneLabel.hidden = count < total
    for (const tab of tabs) {
      const id = tab.dataset.tourTab ?? ''
      tab.dataset.visited = visited.has(id) ? 'true' : 'false'
    }
  }

  const renderPager = (): void => {
    const index = Math.max(
      0,
      tabs.findIndex((tab) => tab.dataset.tourTab === activeId)
    )
    if (currentLabel) {
      currentLabel.textContent = currentTemplate
        .replace('{n}', String(index + 1))
        .replace('{total}', String(total))
        .replace('{label}', labels[index] ?? '')
    }
    if (prevBtn) prevBtn.disabled = index <= 0
    if (nextBtn) {
      const hasNext = index < total - 1
      nextBtn.disabled = !hasNext
      nextBtn.textContent = hasNext
        ? nextTemplate.replace('{label}', labels[index + 1] ?? '')
        : nextDoneLabel
    }
    if (doneLabel && doneText && visited.size === total) {
      doneLabel.textContent = doneText
    }
  }

  const activate = (id: string, focus = false): void => {
    activeId = id
    visited.add(id)
    for (const tab of tabs) {
      const selected = tab.dataset.tourTab === id
      tab.setAttribute('aria-selected', selected ? 'true' : 'false')
      tab.tabIndex = selected ? 0 : -1
      if (selected && focus) tab.focus()
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.tourPanel !== id
    }
    renderProgress()
    renderPager()
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab.dataset.tourTab ?? 'home'))
    tab.addEventListener('keydown', (event) => {
      let nextIndex: number | null = null
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight')
        nextIndex = (index + 1) % tabs.length
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
        nextIndex = (index - 1 + tabs.length) % tabs.length
      if (event.key === 'Home') nextIndex = 0
      if (event.key === 'End') nextIndex = tabs.length - 1
      if (nextIndex === null) return
      event.preventDefault()
      const target = tabs[nextIndex]
      activate(target.dataset.tourTab ?? 'home', true)
    })
  })

  const move = (delta: number): void => {
    const index = Math.max(
      0,
      tabs.findIndex((tab) => tab.dataset.tourTab === activeId)
    )
    const target = tabs[index + delta]
    if (target) activate(target.dataset.tourTab ?? 'home')
  }
  prevBtn?.addEventListener('click', () => move(-1))
  nextBtn?.addEventListener('click', () => move(1))

  for (const jump of queryAll<HTMLButtonElement>(root, '[data-tour-jump]')) {
    jump.addEventListener('click', () => {
      const target = jump.dataset.tourJump
      if (target) activate(target, true)
    })
  }

  activate(activeId)
  return activate
}

function initHome(root: HTMLElement, data: TourData['home']): void {
  const usedEl = query<HTMLElement>(root, '[data-home-used]')
  const meter = query<HTMLElement>(root, '[data-home-meter]')
  const fill = query<HTMLElement>(root, '[data-home-meter-fill]')
  const list = query<HTMLElement>(root, '[data-home-list]')
  const empty = query<HTMLElement>(root, '[data-home-empty]')
  const feedback = query<HTMLElement>(root, '[data-home-feedback]')
  const changesEl = query<HTMLElement>(root, '[data-home-changes]')
  const templateSelect = query<HTMLSelectElement>(root, '[data-home-template]')
  const createBtn = query<HTMLButtonElement>(root, '[data-home-create]')
  const backupBtn = query<HTMLButtonElement>(root, '[data-home-backup]')
  const resetBtn = query<HTMLButtonElement>(root, '[data-home-reset]')
  if (!usedEl || !meter || !fill || !list || !createBtn) return

  const emptyText = empty?.textContent ?? ''
  let used = data.usedStart
  let sampleIndex = 0
  let changesLeft = 10

  const render = (): void => {
    usedEl.textContent = formatDecimal(used)
    const ratio = Math.min(100, (used / data.limit) * 100)
    fill.style.width = `${ratio}%`
    meter.setAttribute('aria-valuenow', used.toFixed(1))
    if (changesEl) {
      changesEl.textContent =
        changesLeft > 0
          ? data.messages.changes.replace('{count}', String(changesLeft))
          : data.messages.changesDue
      changesEl.classList.toggle('is-due', changesLeft <= 0)
    }
  }

  createBtn.addEventListener('click', () => {
    if (used >= data.limit - 0.001) {
      setFeedback(feedback, data.messages.limit)
      return
    }
    const chosen = templateSelect?.value ?? 'mix'
    const sample =
      chosen !== 'mix'
        ? (data.samples.find((item) => item.name === chosen) ?? data.samples[0])
        : data.samples[sampleIndex % data.samples.length]
    if (chosen === 'mix') sampleIndex += 1
    used = Math.min(data.limit, used + sample.size)
    changesLeft = Math.max(0, changesLeft - 1)
    if (empty) empty.hidden = true
    const item = document.createElement('li')
    item.className = 'lp-tour-home-item'
    const name = document.createElement('strong')
    name.textContent = sample.name
    const meta = document.createElement('span')
    meta.textContent = `${sample.format} · ${sample.size.toFixed(1).replace('.', ',')} MB`
    item.append(name, meta)
    list.append(item)
    render()
    setFeedback(feedback, data.messages.created.replace('{name}', sample.name))
  })

  backupBtn?.addEventListener('click', () => {
    changesLeft = 10
    render()
    setFeedback(feedback, data.messages.backup)
  })

  resetBtn?.addEventListener('click', () => {
    used = data.usedStart
    sampleIndex = 0
    changesLeft = 10
    if (templateSelect) templateSelect.value = 'mix'
    list.replaceChildren()
    if (empty) {
      empty.textContent = emptyText
      empty.hidden = false
      list.append(empty)
    }
    render()
    setFeedback(feedback, data.messages.reset)
  })

  render()
}

function initNodes(root: HTMLElement, data: TourData['nodes']): void {
  const search = query<HTMLInputElement>(root, '[data-nodes-search]')
  const rows = queryAll<HTMLElement>(root, '[data-node-row]')
  const empty = query<HTMLElement>(root, '[data-nodes-empty]')
  const selectedEl = query<HTMLElement>(root, '[data-nodes-selected]')
  const exportBtn = query<HTMLButtonElement>(root, '[data-nodes-export]')
  const importBtn = query<HTMLButtonElement>(root, '[data-nodes-import]')
  const deleteBtn = query<HTMLButtonElement>(root, '[data-nodes-delete]')
  const undoBtn = query<HTMLButtonElement>(root, '[data-nodes-undo]')
  const selectAll = query<HTMLInputElement>(root, '[data-nodes-select-all]')
  const feedback = query<HTMLElement>(root, '[data-nodes-feedback]')
  const filters = queryAll<HTMLButtonElement>(root, '[data-nodes-filter]')
  const list = query<HTMLElement>(root, '[data-nodes-list]')
  if (rows.length === 0 || !selectedEl) return

  const template = selectedEl.dataset.template ?? '{count} seleccionados'
  const deleted = new Set<HTMLElement>()
  let activeFormat = 'all'
  let importedCount = 0

  const checkedCount = (): number =>
    rows.filter(
      (row) => !deleted.has(row) && query<HTMLInputElement>(row, '[data-node-check]')?.checked
    ).length

  const visibleRows = (): HTMLElement[] => {
    const needle = search?.value.trim().toLowerCase() ?? ''
    return rows.filter((row) => {
      if (deleted.has(row)) return false
      const name = (row.dataset.name ?? '').toLowerCase()
      const format = row.dataset.format ?? ''
      return name.includes(needle) && (activeFormat === 'all' || format === activeFormat)
    })
  }

  const update = (): void => {
    const visible = new Set(visibleRows())
    for (const row of rows) {
      row.hidden = !visible.has(row)
    }
    if (empty) empty.hidden = visible.size > 0
    selectedEl.textContent = template.replace('{count}', String(checkedCount()))
    if (selectAll) {
      const boxes = Array.from(visible).map((row) =>
        query<HTMLInputElement>(row, '[data-node-check]')
      )
      const checked = boxes.filter((box) => box?.checked).length
      selectAll.checked = visible.size > 0 && checked === visible.size
      selectAll.indeterminate = checked > 0 && checked < visible.size
    }
    if (undoBtn) undoBtn.hidden = deleted.size === 0
  }

  search?.addEventListener('input', update)
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      activeFormat = filter.dataset.nodesFilter ?? 'all'
      for (const candidate of filters) {
        candidate.setAttribute('aria-pressed', candidate === filter ? 'true' : 'false')
      }
      update()
    })
  }
  for (const checkbox of queryAll<HTMLInputElement>(root, '[data-node-check]')) {
    checkbox.addEventListener('change', update)
  }
  selectAll?.addEventListener('change', () => {
    for (const row of visibleRows()) {
      const box = query<HTMLInputElement>(row, '[data-node-check]')
      if (box) box.checked = selectAll.checked
    }
    update()
  })

  exportBtn?.addEventListener('click', () => {
    const count = checkedCount()
    if (count === 0) {
      setFeedback(feedback, data.messages.selectOne)
      return
    }
    setFeedback(feedback, data.messages.exported.replace('{count}', String(count)))
  })

  importBtn?.addEventListener('click', () => {
    if (!list) return
    importedCount += 1
    const fileName = `importado_demo${importedCount > 1 ? `-${importedCount}` : ''}.json`
    const item = document.createElement('li')
    item.className = 'lp-tour-node-row'
    item.dataset.nodeRow = ''
    item.dataset.name = fileName.replace('.json', '')
    item.dataset.format = 'json'
    const label = document.createElement('label')
    label.className = 'lp-tour-check'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.dataset.nodeCheck = ''
    input.addEventListener('change', update)
    const nameSpan = document.createElement('span')
    nameSpan.textContent = fileName.replace('.json', '')
    label.append(input, nameSpan)
    const badge = document.createElement('span')
    badge.className = 'lp-format-badge lp-format-badge--json'
    badge.textContent = 'JSON'
    const meta = document.createElement('span')
    meta.className = 'lp-tour-node-meta'
    meta.textContent = 'Ahora · recién importado'
    item.append(label, badge, meta)
    rows.push(item)
    list.append(item)
    update()
    setFeedback(feedback, data.messages.imported.replace('importado_demo.json', fileName))
  })

  deleteBtn?.addEventListener('click', () => {
    const selected = rows.filter(
      (row) => !deleted.has(row) && query<HTMLInputElement>(row, '[data-node-check]')?.checked
    )
    if (selected.length === 0) {
      setFeedback(feedback, data.messages.deleteNone)
      return
    }
    for (const row of selected) {
      const box = query<HTMLInputElement>(row, '[data-node-check]')
      if (box) box.checked = false
      deleted.add(row)
    }
    update()
    setFeedback(feedback, data.messages.deleted.replace('{count}', String(selected.length)))
  })

  undoBtn?.addEventListener('click', () => {
    deleted.clear()
    update()
    setFeedback(feedback, data.messages.undone)
  })

  update()
}

const FORMATS = ['json', 'toml', 'xml', 'csv', 'ts'] as const
type EditorFormat = (typeof FORMATS)[number]

interface EditorEndpoint {
  id: number
  route: string
  method: string
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function serializeEditorPayload(
  format: EditorFormat,
  payload: {
    name: string
    host: string
    port: number
    ssl: boolean
    endpoints: string[]
  }
): { text: string; warning: boolean } {
  if (format === 'json') return { text: JSON.stringify(payload, null, 2), warning: false }
  if (format === 'toml') {
    const lines = [
      `name = ${JSON.stringify(payload.name)}`,
      `host = ${JSON.stringify(payload.host)}`,
      `port = ${payload.port}`,
      `ssl = ${payload.ssl}`,
      `endpoints = [${payload.endpoints.map((route) => JSON.stringify(route)).join(', ')}]`
    ]
    return { text: lines.join('\n'), warning: false }
  }
  if (format === 'xml') {
    const lines = [
      `<${payload.name || 'nodo'}>`,
      `  <host>${xmlEscape(payload.host)}</host>`,
      `  <port>${payload.port}</port>`,
      `  <ssl>${payload.ssl}</ssl>`,
      '  <endpoints>',
      ...payload.endpoints.map((route) => `    <endpoint>${xmlEscape(route)}</endpoint>`),
      '  </endpoints>',
      `</${payload.name || 'nodo'}>`
    ]
    return { text: lines.join('\n'), warning: false }
  }
  if (format === 'ts') {
    const text = `export const data = ${JSON.stringify(payload, null, 2)} as const\nexport type Nodo = typeof data\nexport default data`
    return { text, warning: false }
  }
  return { text: '', warning: true }
}

function initEditor(root: HTMLElement, data: TourData['editor']): void {
  const nameInput = query<HTMLInputElement>(root, '[data-editor-name]')
  const hostInput = query<HTMLInputElement>(root, '[data-editor-host]')
  const portInput = query<HTMLInputElement>(root, '[data-editor-port]')
  const sslInput = query<HTMLInputElement>(root, '[data-editor-ssl]')
  const formatSelect = query<HTMLSelectElement>(root, '[data-editor-format]')
  const viewButtons = queryAll<HTMLButtonElement>(root, '[data-editor-view]')
  const panes = queryAll<HTMLElement>(root, '[data-editor-pane]')
  const rowsEl = query<HTMLElement>(root, '[data-editor-rows]')
  const addRowBtn = query<HTMLButtonElement>(root, '[data-editor-add-row]')
  const feedback = query<HTMLElement>(root, '[data-editor-feedback]')
  const codeEl = query<HTMLElement>(root, '[data-editor-code]')
  const warningEl = query<HTMLElement>(root, '[data-editor-warning]')
  const graphName = query<HTMLElement>(root, '[data-graph-name]')
  const graphHost = query<HTMLElement>(root, '[data-graph-host]')
  const graphPort = query<HTMLElement>(root, '[data-graph-port]')
  const graphSsl = query<HTMLElement>(root, '[data-graph-ssl]')
  const graphEndpoints = query<HTMLElement>(root, '[data-graph-endpoints]')
  if (!hostInput || !portInput || !sslInput || !rowsEl || !codeEl) return

  const state: {
    name: string
    host: string
    port: number
    ssl: boolean
    format: EditorFormat
    endpoints: EditorEndpoint[]
  } = {
    name: 'api_config',
    host: 'api.dev',
    port: 8443,
    ssl: true,
    format: 'json',
    endpoints: [
      { id: 1, route: '/users', method: 'GET' },
      { id: 2, route: '/posts', method: 'POST' }
    ]
  }
  let nextId = 3

  const renderRows = (): void => {
    rowsEl.replaceChildren()
    for (const endpoint of state.endpoints) {
      const item = document.createElement('li')
      item.className = 'lp-tour-table-row'
      const route = document.createElement('span')
      route.textContent = endpoint.route
      const method = document.createElement('code')
      method.className = `lp-method lp-method--${endpoint.method.toLowerCase()}`
      method.textContent = endpoint.method
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'lp-tour-row-remove'
      remove.dataset.editorRemove = String(endpoint.id)
      remove.setAttribute(
        'aria-label',
        data.messages.removeRowLabel.replace('{route}', endpoint.route)
      )
      remove.textContent = '×'
      remove.addEventListener('click', () => {
        state.endpoints = state.endpoints.filter((candidate) => candidate.id !== endpoint.id)
        render()
        setFeedback(feedback, data.messages.rowRemoved)
      })
      item.append(route, method, remove)
      rowsEl.append(item)
    }
  }

  const render = (): void => {
    renderRows()
    const payload = {
      name: state.name || 'api_config',
      host: state.host,
      port: state.port,
      ssl: state.ssl,
      endpoints: state.endpoints.map((endpoint) => endpoint.route)
    }
    const serialized = serializeEditorPayload(state.format, payload)
    codeEl.textContent = serialized.text
    if (warningEl) warningEl.hidden = !serialized.warning
    if (graphName) graphName.textContent = payload.name
    if (graphHost) graphHost.textContent = state.host || '""'
    if (graphPort) graphPort.textContent = String(state.port)
    if (graphSsl) graphSsl.textContent = String(state.ssl)
    if (graphEndpoints) graphEndpoints.textContent = String(state.endpoints.length)
  }

  const selectView = (view: string): void => {
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', button.dataset.editorView === view ? 'true' : 'false')
    }
    for (const pane of panes) {
      pane.hidden = pane.dataset.editorPane !== view
    }
  }

  nameInput?.addEventListener('input', () => {
    state.name = nameInput.value
    render()
  })
  hostInput.addEventListener('input', () => {
    state.host = hostInput.value
    render()
  })
  portInput.addEventListener('input', () => {
    const value = portInput.valueAsNumber
    state.port = Number.isFinite(value) ? value : 0
    render()
  })
  sslInput.addEventListener('change', () => {
    state.ssl = sslInput.checked
    render()
  })
  formatSelect?.addEventListener('change', () => {
    const next = formatSelect.value
    state.format = (FORMATS as readonly string[]).includes(next) ? (next as EditorFormat) : 'json'
    render()
  })
  for (const button of viewButtons) {
    button.addEventListener('click', () => selectView(button.dataset.editorView ?? 'tree'))
  }
  addRowBtn?.addEventListener('click', () => {
    const id = nextId
    nextId += 1
    state.endpoints.push({
      id,
      route: id === 3 ? '/nuevo' : `/nuevo-${id - 2}`,
      method: 'GET'
    })
    render()
    setFeedback(feedback, data.messages.rowAdded)
  })

  render()
  selectView('tree')
}

function initTemplates(root: HTMLElement, data: TourData['templates']): void {
  const cards = queryAll<HTMLButtonElement>(root, '[data-template-card]')
  const previews = queryAll<HTMLElement>(root, '[data-template-preview]')
  const cta = query<HTMLAnchorElement>(root, '[data-template-cta]')
  const tabButtons = queryAll<HTMLButtonElement>(root, '[data-template-tab]')
  const panes = queryAll<HTMLElement>(root, '[data-template-pane]')
  const search = query<HTMLInputElement>(root, '[data-template-search]')
  const noResults = query<HTMLElement>(root, '[data-template-empty]')
  if (cards.length === 0) return

  for (const card of cards) {
    card.addEventListener('click', () => {
      const id = card.dataset.templateCard ?? ''
      const name = card.dataset.templateName ?? ''
      for (const candidate of cards) {
        candidate.setAttribute('aria-pressed', candidate === card ? 'true' : 'false')
      }
      for (const preview of previews) {
        preview.hidden = preview.dataset.templatePreview !== id
      }
      if (cta) {
        cta.href = `/app?plantilla=${id}`
        const pattern = cta.dataset.labelTemplate ?? 'Usar {name}'
        cta.textContent = pattern.replace('{name}', name)
      }
    })
  }

  const filterCards = (): void => {
    const needle = search?.value.trim().toLowerCase() ?? ''
    let visible = 0
    for (const card of cards) {
      const haystack = (card.dataset.templateSearchText ?? '').toLowerCase()
      const matches = haystack.includes(needle)
      card.hidden = !matches
      if (matches) visible += 1
    }
    if (noResults) noResults.hidden = visible > 0
  }
  search?.addEventListener('input', filterCards)

  for (const button of tabButtons) {
    button.addEventListener('click', () => {
      const target = button.dataset.templateTab ?? 'builtin'
      for (const candidate of tabButtons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
      for (const pane of panes) {
        pane.hidden = pane.dataset.templatePane !== target
      }
    })
  }

  const customPane = query<HTMLElement>(root, '[data-template-pane="custom"]')
  const customCardContainer = query<HTMLElement>(root, '.lp-tour-custom-card')
  const duplicateBtn = query<HTMLButtonElement>(root, '[data-custom-duplicate]')
  const deleteBtn = query<HTMLButtonElement>(root, '[data-custom-delete]')
  const customFeedback = query<HTMLElement>(root, '[data-custom-feedback]')
  const customEmpty = query<HTMLElement>(root, '[data-custom-empty]')
  let copyCount = 0

  const customCards = (): HTMLButtonElement[] =>
    queryAll<HTMLButtonElement>(root, '[data-custom-card]')
  const customPreviews = (): HTMLElement[] => queryAll<HTMLElement>(root, '[data-custom-preview]')

  const selectCustom = (id: string): void => {
    for (const card of customCards()) {
      card.setAttribute('aria-pressed', card.dataset.customCard === id ? 'true' : 'false')
    }
    for (const preview of customPreviews()) {
      preview.hidden = preview.dataset.customPreview !== id
    }
  }

  for (const card of customCards()) {
    card.addEventListener('click', () => selectCustom(card.dataset.customCard ?? ''))
  }

  duplicateBtn?.addEventListener('click', () => {
    const selected = customCards().find((card) => card.getAttribute('aria-pressed') === 'true')
    if (!selected || !customCardContainer) return
    copyCount += 1
    const sourceId = selected.dataset.customCard ?? ''
    const sourceName = selected.dataset.customName ?? 'Plantilla'
    const newId = `copia-${copyCount}`
    const newName = `${sourceName} (copia)`
    const clone = selected.cloneNode(true) as HTMLButtonElement
    clone.dataset.customCard = newId
    clone.dataset.customName = newName
    clone.setAttribute('aria-pressed', 'false')
    const strong = clone.querySelector('strong')
    if (strong) strong.textContent = newName
    clone.addEventListener('click', () => selectCustom(newId))
    selected.after(clone)
    const sourcePreview = customPreviews().find(
      (preview) => preview.dataset.customPreview === sourceId
    )
    if (sourcePreview) {
      const clonePreview = sourcePreview.cloneNode(true) as HTMLElement
      clonePreview.dataset.customPreview = newId
      clonePreview.hidden = true
      sourcePreview.after(clonePreview)
    }
    if (customEmpty) customEmpty.hidden = true
    selectCustom(newId)
    setFeedback(customFeedback, data.messages.duplicated.replace('{name}', newName))
  })

  deleteBtn?.addEventListener('click', () => {
    const cardsNow = customCards()
    const selected = cardsNow.find((card) => card.getAttribute('aria-pressed') === 'true')
    if (!selected) return
    const id = selected.dataset.customCard ?? ''
    const preview = customPreviews().find((candidate) => candidate.dataset.customPreview === id)
    selected.remove()
    preview?.remove()
    const remaining = customCards()
    if (remaining.length === 0) {
      if (customEmpty) customEmpty.hidden = false
      if (duplicateBtn) duplicateBtn.disabled = true
      if (deleteBtn) deleteBtn.disabled = true
    } else {
      selectCustom(remaining[0].dataset.customCard ?? '')
    }
    setFeedback(customFeedback, data.messages.deleted)
  })

  if (customPane) {
    for (const preview of customPreviews()) {
      preview.hidden = preview.dataset.customPreview !== 'presupuesto'
    }
  }
  filterCards()
}

function initPlayground(root: HTMLElement, data: TourData['playground']): void {
  const methodSelect = query<HTMLSelectElement>(root, '[data-pg-method]')
  const urlInput = query<HTMLInputElement>(root, '[data-pg-url]')
  const sendBtn = query<HTMLButtonElement>(root, '[data-pg-send]')
  const sampleButtons = queryAll<HTMLButtonElement>(root, '[data-pg-sample]')
  const empty = query<HTMLElement>(root, '[data-pg-empty]')
  const result = query<HTMLElement>(root, '[data-pg-result]')
  const statusEl = query<HTMLElement>(root, '[data-pg-status]')
  const timeEl = query<HTMLElement>(root, '[data-pg-time]')
  const sizeEl = query<HTMLElement>(root, '[data-pg-size]')
  const localEl = query<HTMLElement>(root, '[data-pg-local]')
  const output = query<HTMLElement>(root, '[data-pg-output]')
  const convertBtn = query<HTMLButtonElement>(root, '[data-pg-convert]')
  const saveBtn = query<HTMLButtonElement>(root, '[data-pg-save]')
  const feedback = query<HTMLElement>(root, '[data-pg-feedback]')
  const baseInput = query<HTMLInputElement>(root, '[data-pg-base]')
  const tokenInput = query<HTMLInputElement>(root, '[data-pg-token]')
  const historyList = query<HTMLElement>(root, '[data-pg-history]')
  const historyEmpty = query<HTMLElement>(root, '[data-pg-history-empty]')
  if (!methodSelect || !urlInput || !sendBtn || !empty || !result || !output) return

  const emptyText = empty.textContent ?? ''
  const sendText = sendBtn.textContent ?? ''
  let timer: ReturnType<typeof setTimeout> | undefined
  const history: Array<{ method: string; url: string; status: string }> = []

  const resolveVariables = (text: string): string => {
    const base = (baseInput?.value.trim() ?? 'https://api.ejemplo.dev').replace(/\/+$/, '')
    const token = tokenInput?.value ?? ''
    return text.replace(/\{\{\s*baseUrl\s*\}\}/gi, base).replace(/\{\{\s*token\s*\}\}/gi, token)
  }

  const renderHistory = (): void => {
    if (!historyList) return
    historyList.replaceChildren()
    if (historyEmpty) historyEmpty.hidden = history.length > 0
    for (const entry of history) {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'lp-tour-history-item'
      button.textContent = data.messages.historyMeta
        .replace('{method}', entry.method)
        .replace('{url}', entry.url)
        .replace('{status}', entry.status)
      button.addEventListener('click', () => {
        methodSelect.value = entry.method
        urlInput.value = entry.url
        for (const candidate of sampleButtons) candidate.setAttribute('aria-pressed', 'false')
      })
      item.append(button)
      historyList.append(item)
    }
  }

  const pushHistory = (method: string, url: string, status: string): void => {
    history.unshift({ method, url, status })
    if (history.length > 4) history.length = 4
    renderHistory()
  }

  const resolveScenario = (method: string, rawUrl: string): PlaygroundScenario => {
    const resolved = resolveVariables(rawUrl).trim()
    const matched = Object.values(data.scenarios).find(
      (scenario) => scenario.method === method && resolveVariables(scenario.url).trim() === resolved
    )
    if (matched) return matched
    if (resolved.includes('999')) return data.scenarios.missing
    if (resolved.startsWith('/api/') || resolved.includes('/api/d/')) return data.scenarios.local
    if (method === 'POST') return data.scenarios.create
    return {
      method,
      url: resolved,
      status: '200 OK',
      time: 96,
      size: '48 B',
      local: resolved.startsWith('/'),
      body: { ok: true, method, url: resolved }
    }
  }

  const selectSample = (key: string): void => {
    const scenario = data.scenarios[key]
    if (!scenario) return
    methodSelect.value = scenario.method
    if (methodSelect.value !== scenario.method) methodSelect.value = 'GET'
    urlInput.value = scenario.url
    for (const button of sampleButtons) {
      button.setAttribute('aria-pressed', button.dataset.pgSample === key ? 'true' : 'false')
    }
  }

  for (const button of sampleButtons) {
    button.addEventListener('click', () => selectSample(button.dataset.pgSample ?? ''))
  }
  for (const control of [methodSelect, urlInput]) {
    control.addEventListener(control === urlInput ? 'input' : 'change', () => {
      for (const button of sampleButtons) button.setAttribute('aria-pressed', 'false')
    })
  }

  sendBtn.addEventListener('click', () => {
    if (timer) clearTimeout(timer)
    const method = methodSelect.value
    const rawUrl = urlInput.value.trim()
    const resolvedUrl = resolveVariables(rawUrl).trim()
    sendBtn.disabled = true
    sendBtn.textContent = data.messages.sending
    result.hidden = true
    empty.hidden = false
    empty.textContent = data.messages.sending
    if (feedback) feedback.hidden = true
    timer = setTimeout(() => {
      const scenario = resolveScenario(method, rawUrl)
      if (statusEl) {
        statusEl.textContent = scenario.status
        statusEl.classList.toggle(
          'is-error',
          scenario.status.startsWith('4') || scenario.status.startsWith('5')
        )
      }
      if (timeEl) timeEl.textContent = `${scenario.time} ms`
      if (sizeEl) sizeEl.textContent = scenario.size
      if (localEl) localEl.hidden = !scenario.local
      output.textContent = JSON.stringify(scenario.body, null, 2)
      empty.hidden = true
      empty.textContent = emptyText
      result.hidden = false
      sendBtn.disabled = false
      sendBtn.textContent = sendText
      pushHistory(method, resolvedUrl || rawUrl, scenario.status)
    }, 420)
  })

  convertBtn?.addEventListener('click', () => {
    setFeedback(feedback, data.messages.converted)
  })

  saveBtn?.addEventListener('click', () => {
    const name = `${methodSelect.value} ${urlInput.value.trim()}`
    setFeedback(feedback, data.messages.saved.replace('{name}', name))
  })

  // Mantiene la URL con variable en la carga inicial para enseñar la interpolación.
  for (const button of sampleButtons) {
    button.setAttribute('aria-pressed', button.dataset.pgSample === 'pokemons' ? 'true' : 'false')
  }
  renderHistory()
}

function initApis(root: HTMLElement, data: TourData['apis']): void {
  const buttons = queryAll<HTMLButtonElement>(root, '[data-api-scenario]')
  const flow = query<HTMLElement>(root, '[data-api-flow]')
  const trace = query<HTMLElement>(root, '[data-api-trace]')
  const statusEl = query<HTMLElement>(root, '[data-api-status]')
  const durationEl = query<HTMLElement>(root, '[data-api-duration]')
  const output = query<HTMLElement>(root, '[data-api-output]')
  const playBtn = query<HTMLButtonElement>(root, '[data-api-play]')
  const copyBtn = query<HTMLButtonElement>(root, '[data-api-copy]')
  const feedback = query<HTMLElement>(root, '[data-api-feedback]')
  if (buttons.length === 0 || !flow || !trace || !output) return

  let activeKey = 'list'
  let playToken = 0
  let timers: Array<ReturnType<typeof setTimeout>> = []

  const clearPlay = (): void => {
    playToken += 1
    for (const timer of timers) clearTimeout(timer)
    timers = []
    if (playBtn) {
      playBtn.disabled = false
      playBtn.textContent = data.messages.playTrace
    }
  }

  const currentScenario = (): TourApiScenario | undefined =>
    data.scenarios.find((candidate) => candidate.key === activeKey)

  const renderScenario = (key: string): void => {
    const scenario = data.scenarios.find((candidate) => candidate.key === key)
    if (!scenario) return
    clearPlay()
    activeKey = key
    for (const button of buttons) {
      button.setAttribute('aria-pressed', button.dataset.apiScenario === key ? 'true' : 'false')
    }
    flow.replaceChildren(
      ...scenario.steps.map((step) => {
        const span = document.createElement('span')
        span.className = `lp-flow-step${step.type === 'condition' ? ' lp-flow-step--condition' : ''}`
        const type = document.createElement('b')
        type.textContent = step.type
        span.append(type, document.createTextNode(` ${step.label}`))
        return span
      })
    )
    trace.replaceChildren(
      ...scenario.trace.map((item) => {
        const li = document.createElement('li')
        li.className = item.ok ? 'is-ok' : 'is-error'
        const time = document.createElement('em')
        time.textContent = `${item.ms} ${data.messages.ms}`
        li.append(document.createTextNode(`${item.ok ? '✓' : '✗'} ${item.name} `), time)
        return li
      })
    )
    if (statusEl) {
      statusEl.textContent = scenario.status
      statusEl.classList.toggle(
        'is-error',
        scenario.status.startsWith('4') || scenario.status.startsWith('5')
      )
    }
    if (durationEl) durationEl.textContent = `${scenario.duration} ${data.messages.ms}`
    output.textContent = JSON.stringify(scenario.body, null, 2)
    if (feedback) feedback.hidden = true
  }

  for (const button of buttons) {
    button.addEventListener('click', () => renderScenario(button.dataset.apiScenario ?? 'list'))
  }

  playBtn?.addEventListener('click', () => {
    const scenario = currentScenario()
    if (!scenario) return
    clearPlay()
    const token = playToken
    const traceItems = queryAll<HTMLElement>(trace, 'li')
    const flowSteps = queryAll<HTMLElement>(flow, '.lp-flow-step')
    for (const item of traceItems) item.hidden = true
    for (const step of flowSteps) step.classList.remove('is-active')
    playBtn.disabled = true
    playBtn.textContent = data.messages.playingTrace
    traceItems.forEach((item, index) => {
      const timer = setTimeout(
        () => {
          if (token !== playToken) return
          item.hidden = false
          flowSteps.forEach((step, stepIndex) => {
            step.classList.toggle('is-active', stepIndex <= index)
          })
          if (index === traceItems.length - 1) {
            playBtn.disabled = false
            playBtn.textContent = data.messages.playTrace
          }
        },
        320 * (index + 1)
      )
      timers.push(timer)
    })
  })

  copyBtn?.addEventListener('click', () => {
    const scenario = currentScenario()
    if (!scenario) return
    setFeedback(
      feedback,
      data.messages.copied.replace('{method}', scenario.method).replace('{path}', scenario.path)
    )
  })

  renderScenario('list')
}

function initSettings(root: HTMLElement, data: TourData['settings']): void {
  const preview = query<HTMLElement>(root, '[data-settings-preview]')
  const themeButtons = queryAll<HTMLButtonElement>(root, '[data-settings-theme]')
  const langButtons = queryAll<HTMLButtonElement>(root, '[data-settings-lang]')
  const labels = queryAll<HTMLElement>(root, '[data-settings-label]')
  const optionLabels = queryAll<HTMLOptionElement>(root, '[data-settings-option]')
  const formatSelect = query<HTMLSelectElement>(root, '[data-settings-format]')
  const viewSelect = query<HTMLSelectElement>(root, '[data-settings-view]')
  const motionInput = query<HTMLInputElement>(root, '[data-settings-motion]')
  const summary = query<HTMLElement>(root, '[data-settings-summary]')
  const actionButtons = queryAll<HTMLButtonElement>(root, '[data-settings-action]')
  const feedback = query<HTMLElement>(root, '[data-settings-feedback]')

  const state: {
    theme: 'light' | 'dark' | 'system'
    language: Locale
    format: string
    view: string
    motion: boolean
  } = { theme: 'light', language: 'es', format: 'json', view: 'tree', motion: false }

  const localized = (value: string | undefined, fallback = ''): string => {
    const labelsFor = data.labels.options[value ?? '']
    if (!labelsFor) return fallback
    return labelsFor[state.language]
  }

  const updateSummary = (): void => {
    if (!summary) return
    const template = data.labels.summary[state.language]
    const motion = state.motion
      ? data.labels.motion.reduced[state.language]
      : data.labels.motion.full[state.language]
    summary.textContent = template
      .replace('{format}', state.format.toUpperCase())
      .replace('{view}', localized(state.view, state.view))
      .replace('{motion}', motion)
      .replace('{theme}', localized(state.theme, state.theme))
  }

  const applyLanguage = (): void => {
    const key = state.language
    for (const label of labels) {
      const text = key === 'en' ? label.dataset.en : label.dataset.es
      if (text) label.textContent = text
    }
    for (const option of optionLabels) {
      const text = key === 'en' ? option.dataset.en : option.dataset.es
      if (text) option.textContent = text
    }
    updateSummary()
  }

  for (const button of themeButtons) {
    button.addEventListener('click', () => {
      const theme = button.dataset.settingsTheme
      state.theme = theme === 'dark' || theme === 'system' ? theme : 'light'
      if (preview) {
        const dark =
          state.theme === 'dark' ||
          (state.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        preview.classList.toggle('is-dark', dark)
      }
      for (const candidate of themeButtons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
      updateSummary()
    })
  }

  for (const button of langButtons) {
    button.addEventListener('click', () => {
      state.language = button.dataset.settingsLang === 'en' ? 'en' : 'es'
      for (const candidate of langButtons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
      applyLanguage()
    })
  }

  formatSelect?.addEventListener('change', () => {
    state.format = formatSelect.value
    updateSummary()
  })
  viewSelect?.addEventListener('change', () => {
    state.view = viewSelect.value
    updateSummary()
  })
  motionInput?.addEventListener('change', () => {
    state.motion = motionInput.checked
    updateSummary()
  })

  for (const button of actionButtons) {
    button.addEventListener('click', () => {
      const action = button.dataset.settingsAction
      const text =
        action === 'backup'
          ? data.messages.backup
          : action === 'diagnostics'
            ? data.messages.diagnostics
            : action === 'project'
              ? data.messages.project
              : action === 'history'
                ? data.messages.history
                : action === 'clear'
                  ? data.messages.clear
                  : ''
      if (text) setFeedback(feedback, text)
    })
  }
  applyLanguage()
}

function initGithub(root: HTMLElement, data: TourData['github']): void {
  const buttons = queryAll<HTMLButtonElement>(root, '[data-github-file]')
  const preview = query<HTMLElement>(root, '[data-github-preview]')
  const openBtn = query<HTMLButtonElement>(root, '[data-github-open]')
  const commitBtn = query<HTMLButtonElement>(root, '[data-github-commit]')
  const conflictBtn = query<HTMLButtonElement>(root, '[data-github-conflict]')
  const branchSelect = query<HTMLSelectElement>(root, '[data-github-branch]')
  const messageInput = query<HTMLInputElement>(root, '[data-github-message]')
  const diffFile = query<HTMLElement>(root, '[data-github-diff-file]')
  const diffBranch = query<HTMLElement>(root, '[data-github-diff-branch]')
  const diffBody = query<HTMLElement>(root, '[data-github-diff-body]')
  const feedback = query<HTMLElement>(root, '[data-github-feedback]')
  if (buttons.length === 0) return

  let selected = data.files[0]

  const renderDiff = (): void => {
    if (diffFile) diffFile.textContent = selected.path
    if (!diffBody) return
    diffBody.replaceChildren(
      ...selected.diff.map((line) => {
        const span = document.createElement('span')
        span.className = `lp-diff-${line.kind}`
        span.textContent = line.text
        return span
      })
    )
  }

  const syncBranch = (): void => {
    if (diffBranch) diffBranch.textContent = branchSelect?.value ?? 'main'
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const file = data.files.find((candidate) => candidate.id === button.dataset.githubFile)
      if (!file) return
      selected = file
      if (preview) preview.textContent = file.preview
      if (messageInput) {
        messageInput.value = data.messages.commitMessageTemplate.replace('{path}', file.path)
      }
      feedback?.classList.remove('is-warning')
      renderDiff()
      for (const candidate of buttons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
    })
  }
  branchSelect?.addEventListener('change', syncBranch)
  openBtn?.addEventListener('click', () => {
    feedback?.classList.remove('is-warning')
    setFeedback(feedback, data.messages.opened.replace('{name}', selected.name))
  })
  conflictBtn?.addEventListener('click', () => {
    setFeedback(feedback, data.messages.conflictMessage)
    feedback?.classList.add('is-warning')
  })
  commitBtn?.addEventListener('click', () => {
    feedback?.classList.remove('is-warning')
    const branch = branchSelect?.value ?? 'main'
    const message =
      messageInput?.value.trim() ||
      data.messages.commitMessageTemplate.replace('{path}', selected.path)
    setFeedback(
      feedback,
      data.messages.committed.replace('{branch}', branch).replace('{message}', message)
    )
  })
  renderDiff()
  syncBranch()
}

export function initAppTour(): void {
  const root = document.querySelector<HTMLElement>('[data-tour-root]')
  if (!root || root.dataset.tourReady === 'true') return
  const dataEl = document.getElementById('app-tour-data')
  if (!dataEl?.textContent) return
  let data: TourData
  try {
    data = JSON.parse(dataEl.textContent) as TourData
  } catch {
    return
  }
  root.dataset.tourReady = 'true'
  initTabs(root)
  initHome(root, data.home)
  initNodes(root, data.nodes)
  initEditor(root, data.editor)
  initTemplates(root, data.templates)
  initPlayground(root, data.playground)
  initApis(root, data.apis)
  initSettings(root, data.settings)
  initGithub(root, data.github)
}
