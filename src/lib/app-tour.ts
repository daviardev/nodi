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

interface TourData {
  home: {
    samples: Array<{ name: string; format: string; size: number }>
    usedStart: number
    limit: number
    messages: { created: string; limit: string; backup: string; reset: string }
  }
  nodes: {
    messages: { selected: string; exported: string; selectOne: string }
  }
  editor: {
    messages: { rowAdded: string }
  }
  playground: {
    scenarios: Record<string, PlaygroundScenario>
    messages: { sending: string; converted: string }
  }
  apis: {
    scenarios: TourApiScenario[]
    messages: { ms: string }
  }
  settings: {
    messages: { backup: string; diagnostics: string; project: string }
  }
  github: {
    files: Array<{ id: string; path: string; name: string; preview: string }>
    messages: { opened: string; committed: string }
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

function initTabs(root: HTMLElement): void {
  const tabs = queryAll<HTMLButtonElement>(root, '[data-tour-tab]')
  const panels = queryAll<HTMLElement>(root, '[data-tour-panel]')
  if (tabs.length === 0 || panels.length === 0) return

  const activate = (id: string, focus = false): void => {
    for (const tab of tabs) {
      const selected = tab.dataset.tourTab === id
      tab.setAttribute('aria-selected', selected ? 'true' : 'false')
      tab.tabIndex = selected ? 0 : -1
      if (selected && focus) tab.focus()
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.tourPanel !== id
    }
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
}

function initHome(root: HTMLElement, data: TourData['home']): void {
  const usedEl = query<HTMLElement>(root, '[data-home-used]')
  const meter = query<HTMLElement>(root, '[data-home-meter]')
  const fill = query<HTMLElement>(root, '[data-home-meter-fill]')
  const list = query<HTMLElement>(root, '[data-home-list]')
  const empty = query<HTMLElement>(root, '[data-home-empty]')
  const feedback = query<HTMLElement>(root, '[data-home-feedback]')
  const createBtn = query<HTMLButtonElement>(root, '[data-home-create]')
  const backupBtn = query<HTMLButtonElement>(root, '[data-home-backup]')
  const resetBtn = query<HTMLButtonElement>(root, '[data-home-reset]')
  if (!usedEl || !meter || !fill || !list || !createBtn) return

  const emptyText = empty?.textContent ?? ''
  let used = data.usedStart
  let sampleIndex = 0

  const render = (): void => {
    usedEl.textContent = formatDecimal(used)
    const ratio = Math.min(100, (used / data.limit) * 100)
    fill.style.width = `${ratio}%`
    meter.setAttribute('aria-valuenow', used.toFixed(1))
  }

  createBtn.addEventListener('click', () => {
    if (used >= data.limit - 0.001) {
      setFeedback(feedback, data.messages.limit)
      return
    }
    const sample = data.samples[sampleIndex % data.samples.length]
    sampleIndex += 1
    used = Math.min(data.limit, used + sample.size)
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
    setFeedback(feedback, data.messages.backup)
  })

  resetBtn?.addEventListener('click', () => {
    used = data.usedStart
    sampleIndex = 0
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
  const feedback = query<HTMLElement>(root, '[data-nodes-feedback]')
  const filters = queryAll<HTMLButtonElement>(root, '[data-nodes-filter]')
  if (rows.length === 0 || !selectedEl) return

  const template = selectedEl.dataset.template ?? '{count} seleccionados'
  let activeFormat = 'all'

  const checkedCount = (): number =>
    rows.filter((row) => query<HTMLInputElement>(row, '[data-node-check]')?.checked).length

  const update = (): void => {
    const needle = search?.value.trim().toLowerCase() ?? ''
    let visible = 0
    for (const row of rows) {
      const name = (row.dataset.name ?? '').toLowerCase()
      const format = row.dataset.format ?? ''
      const matches = name.includes(needle) && (activeFormat === 'all' || format === activeFormat)
      row.hidden = !matches
      if (matches) visible += 1
    }
    if (empty) empty.hidden = visible > 0
    selectedEl.textContent = template.replace('{count}', String(checkedCount()))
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
  exportBtn?.addEventListener('click', () => {
    const count = checkedCount()
    if (count === 0) {
      setFeedback(feedback, data.messages.selectOne)
      return
    }
    setFeedback(feedback, data.messages.exported.replace('{count}', String(count)))
  })
  update()
}

function initEditor(root: HTMLElement, data: TourData['editor']): void {
  const hostInput = query<HTMLInputElement>(root, '[data-editor-host]')
  const portInput = query<HTMLInputElement>(root, '[data-editor-port]')
  const sslInput = query<HTMLInputElement>(root, '[data-editor-ssl]')
  const viewButtons = queryAll<HTMLButtonElement>(root, '[data-editor-view]')
  const panes = queryAll<HTMLElement>(root, '[data-editor-pane]')
  const rowsEl = query<HTMLElement>(root, '[data-editor-rows]')
  const addRowBtn = query<HTMLButtonElement>(root, '[data-editor-add-row]')
  const feedback = query<HTMLElement>(root, '[data-editor-feedback]')
  const codeEl = query<HTMLElement>(root, '[data-editor-code]')
  const graphHost = query<HTMLElement>(root, '[data-graph-host]')
  const graphPort = query<HTMLElement>(root, '[data-graph-port]')
  const graphSsl = query<HTMLElement>(root, '[data-graph-ssl]')
  const graphEndpoints = query<HTMLElement>(root, '[data-graph-endpoints]')
  if (!hostInput || !portInput || !sslInput || !rowsEl || !codeEl) return

  const state = {
    host: 'api.dev',
    port: 8443,
    ssl: true,
    endpoints: [
      { id: 1, route: '/users', method: 'GET' },
      { id: 2, route: '/posts', method: 'POST' }
    ]
  }
  let nextId = 3

  const render = (): void => {
    rowsEl.replaceChildren()
    for (const endpoint of state.endpoints) {
      const item = document.createElement('li')
      item.className = 'lp-tour-table-row'
      const route = document.createElement('span')
      route.textContent = endpoint.route
      const method = document.createElement('code')
      method.className = `lp-method lp-method--${endpoint.method.toLowerCase()}`
      method.textContent = endpoint.method
      item.append(route, method)
      rowsEl.append(item)
    }
    const payload = {
      name: 'api_config',
      host: state.host,
      port: state.port,
      ssl: state.ssl,
      endpoints: state.endpoints.map((endpoint) => endpoint.route)
    }
    codeEl.textContent = JSON.stringify(payload, null, 2)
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

function initTemplates(root: HTMLElement): void {
  const cards = queryAll<HTMLButtonElement>(root, '[data-template-card]')
  const previews = queryAll<HTMLElement>(root, '[data-template-preview]')
  const cta = query<HTMLAnchorElement>(root, '[data-template-cta]')
  const tabButtons = queryAll<HTMLButtonElement>(root, '[data-template-tab]')
  const panes = queryAll<HTMLElement>(root, '[data-template-pane]')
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
  const feedback = query<HTMLElement>(root, '[data-pg-feedback]')
  if (!methodSelect || !urlInput || !sendBtn || !empty || !result || !output) return

  const emptyText = empty.textContent ?? ''
  const sendText = sendBtn.textContent ?? ''
  let timer: ReturnType<typeof setTimeout> | undefined

  const resolveScenario = (method: string, url: string): PlaygroundScenario => {
    const matched = Object.values(data.scenarios).find(
      (scenario) => scenario.method === method && scenario.url === url
    )
    if (matched) return matched
    if (url.includes('999')) return data.scenarios.missing
    if (url.startsWith('/api/') || url.includes('/api/d/')) return data.scenarios.local
    if (method === 'POST') return data.scenarios.create
    return {
      method,
      url,
      status: '200 OK',
      time: 96,
      size: '48 B',
      local: url.startsWith('/'),
      body: { ok: true, method, url }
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
    const url = urlInput.value.trim()
    sendBtn.disabled = true
    sendBtn.textContent = data.messages.sending
    result.hidden = true
    empty.hidden = false
    empty.textContent = data.messages.sending
    if (feedback) feedback.hidden = true
    timer = setTimeout(() => {
      const scenario = resolveScenario(method, url)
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
    }, 420)
  })

  convertBtn?.addEventListener('click', () => {
    setFeedback(feedback, data.messages.converted)
  })

  selectSample('pokemons')
}

function initApis(root: HTMLElement, data: TourData['apis']): void {
  const buttons = queryAll<HTMLButtonElement>(root, '[data-api-scenario]')
  const flow = query<HTMLElement>(root, '[data-api-flow]')
  const trace = query<HTMLElement>(root, '[data-api-trace]')
  const statusEl = query<HTMLElement>(root, '[data-api-status]')
  const durationEl = query<HTMLElement>(root, '[data-api-duration]')
  const output = query<HTMLElement>(root, '[data-api-output]')
  if (buttons.length === 0 || !flow || !trace || !output) return

  const renderScenario = (key: string): void => {
    const scenario = data.scenarios.find((candidate) => candidate.key === key)
    if (!scenario) return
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
  }

  for (const button of buttons) {
    button.addEventListener('click', () => renderScenario(button.dataset.apiScenario ?? 'list'))
  }
  renderScenario('list')
}

function initSettings(root: HTMLElement, data: TourData['settings']): void {
  const preview = query<HTMLElement>(root, '[data-settings-preview]')
  const themeButtons = queryAll<HTMLButtonElement>(root, '[data-settings-theme]')
  const langButtons = queryAll<HTMLButtonElement>(root, '[data-settings-lang]')
  const labels = queryAll<HTMLElement>(root, '[data-settings-label]')
  const actionButtons = queryAll<HTMLButtonElement>(root, '[data-settings-action]')
  const feedback = query<HTMLElement>(root, '[data-settings-feedback]')
  let language: 'es' | 'en' = 'es'

  const applyLanguage = (): void => {
    for (const label of labels) {
      const text = language === 'en' ? label.dataset.en : label.dataset.es
      if (text) label.textContent = text
    }
  }

  for (const button of themeButtons) {
    button.addEventListener('click', () => {
      const theme = button.dataset.settingsTheme ?? 'light'
      if (preview) {
        const dark =
          theme === 'dark' ||
          (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        preview.classList.toggle('is-dark', dark)
      }
      for (const candidate of themeButtons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
    })
  }

  for (const button of langButtons) {
    button.addEventListener('click', () => {
      language = button.dataset.settingsLang === 'en' ? 'en' : 'es'
      for (const candidate of langButtons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
      applyLanguage()
    })
  }

  for (const button of actionButtons) {
    button.addEventListener('click', () => {
      const action = button.dataset.settingsAction
      if (action === 'backup') setFeedback(feedback, data.messages.backup)
      if (action === 'diagnostics') setFeedback(feedback, data.messages.diagnostics)
      if (action === 'project') setFeedback(feedback, data.messages.project)
    })
  }
  applyLanguage()
}

function initGithub(root: HTMLElement, data: TourData['github']): void {
  const buttons = queryAll<HTMLButtonElement>(root, '[data-github-file]')
  const preview = query<HTMLElement>(root, '[data-github-preview]')
  const openBtn = query<HTMLButtonElement>(root, '[data-github-open]')
  const commitBtn = query<HTMLButtonElement>(root, '[data-github-commit]')
  const feedback = query<HTMLElement>(root, '[data-github-feedback]')
  if (buttons.length === 0) return

  let selected = data.files[0]
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const file = data.files.find((candidate) => candidate.id === button.dataset.githubFile)
      if (!file) return
      selected = file
      if (preview) preview.textContent = file.preview
      for (const candidate of buttons) {
        candidate.setAttribute('aria-pressed', candidate === button ? 'true' : 'false')
      }
    })
  }
  openBtn?.addEventListener('click', () => {
    setFeedback(feedback, data.messages.opened.replace('{name}', selected.name))
  })
  commitBtn?.addEventListener('click', () => {
    setFeedback(feedback, data.messages.committed)
  })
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
  initTemplates(root)
  initPlayground(root, data.playground)
  initApis(root, data.apis)
  initSettings(root, data.settings)
  initGithub(root, data.github)
}
