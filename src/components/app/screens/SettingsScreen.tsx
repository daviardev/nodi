import settingsCss from '@/styles/settings.css?url'
import { ensureStylesheet } from '@/lib/ensure-stylesheet'

ensureStylesheet(settingsCss)

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import {
  AlertTriangle,
  Braces,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Keyboard,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserRound
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { parseLocalState } from '@/storage/local'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { decryptBackup, encryptBackup, isEncryptedBackup } from '@/lib/backup-crypto'
import { APP_VERSION, buildDiagnostics } from '@/lib/diagnostics'
import { formatDateTime } from '@/lib/format'
import {
  THEME_PREFERENCES,
  createBackupFilename,
  downloadTextFile,
  formatBytes,
  getLocalAdapter,
  type ClearDataScope,
  type ThemePreference,
  type AppLanguage,
  LANGUAGES,
  type WorkspaceEditorView
} from '@/storage'
import { useApisStore, resetApisStore } from '@/stores/apis'
import { useEditorStore } from '@/stores/editor'
import { resetPlaygroundStore, usePlaygroundStore } from '@/stores/playground'
import { useWorkspaceStore } from '@/stores/workspace'

type SelectionKey = 'nodes' | 'requests' | 'environments' | 'apis' | 'templates'
interface SelectionGroup {
  key: SelectionKey
  title: string
  items: Array<{ id: string; label: string }>
}
type SelectionState = Record<SelectionKey, Set<string>>

function emptySelection(): SelectionState {
  return {
    nodes: new Set(),
    requests: new Set(),
    environments: new Set(),
    apis: new Set(),
    templates: new Set()
  }
}

const copy = es.app.settings
const prefsCopy = copy.preferences
const localCopy = copy.local
const accountCopy = copy.account
const apisCopy = copy.apis

const EDITOR_VIEWS: WorkspaceEditorView[] = ['tree', 'table', 'code', 'graph']

function getDefaultFormats() {
  return FORMAT_IDS.map((format) => ({ value: format, label: es.common.formats[format] }))
}

function getViewOptions() {
  return EDITOR_VIEWS.map((view) => ({ value: view, label: prefsCopy.views[view] }))
}

function getThemeOptions() {
  return THEME_PREFERENCES.map((theme) => ({ value: theme, label: prefsCopy.themes[theme] }))
}

function getLanguageOptions() {
  return LANGUAGES.map((language) => ({ value: language, label: prefsCopy.languages[language] }))
}

interface RestorePending {
  text: string
  summary: {
    nodes: number
    templates: number
    requests: number
    environments: number
    apis: number
    endpoints: number
  }
}

interface ClearConfirmCopy {
  title: string
  text: string
  confirm: string
  done: string
}

function getClearCopy(): Record<ClearDataScope, ClearConfirmCopy> {
  return {
    nodes: {
      title: localCopy.confirmNodesTitle,
      text: localCopy.confirmNodesText,
      confirm: localCopy.confirmNodesConfirm,
      done: localCopy.deletedNodes
    },
    versions: {
      title: localCopy.confirmVersionsTitle,
      text: localCopy.confirmVersionsText,
      confirm: localCopy.confirmVersionsConfirm,
      done: localCopy.deletedVersions
    },
    playground: {
      title: localCopy.confirmPlaygroundTitle,
      text: localCopy.confirmPlaygroundText,
      confirm: localCopy.confirmPlaygroundConfirm,
      done: localCopy.deletedPlayground
    },
    apis: {
      title: localCopy.confirmApisTitle,
      text: localCopy.confirmApisText,
      confirm: localCopy.confirmApisConfirm,
      done: localCopy.deletedApis
    },
    all: {
      title: localCopy.confirmAllTitle,
      text: localCopy.confirmAllText,
      confirm: localCopy.confirmAllConfirm,
      done: localCopy.clearedAll
    }
  }
}

type CountKey = keyof typeof localCopy.counts

function countText(value: number, key: CountKey): string {
  const label = value === 1 ? localCopy.countsOne[key] : localCopy.counts[key]
  return `${value} ${label}`
}

function restoreSummaryText(summary: RestorePending['summary']): string {
  return [
    countText(summary.nodes, 'nodes'),
    countText(summary.templates, 'templates'),
    countText(summary.requests, 'requests'),
    countText(summary.environments, 'environments'),
    countText(summary.apis, 'apis'),
    countText(summary.endpoints, 'endpoints')
  ].join(' · ')
}

function formatRunTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'short' }).format(
      new Date(iso)
    )
  } catch {
    return iso
  }
}

export function SettingsScreen() {
  const DEFAULT_FORMATS = getDefaultFormats()
  const VIEW_OPTIONS = getViewOptions()
  const THEME_OPTIONS = getThemeOptions()
  const LANGUAGE_OPTIONS = getLanguageOptions()
  const status = useWorkspaceStore((state) => state.status)
  const settings = useWorkspaceStore((state) => state.settings)
  const summary = useWorkspaceStore((state) => state.summary)
  const breakdown = useWorkspaceStore((state) => state.breakdown)
  const backup = useWorkspaceStore((state) => state.backup)
  const markBackupExported = useWorkspaceStore((state) => state.markBackupExported)
  const corrupt = useWorkspaceStore((state) => state.corrupt)
  const initWorkspace = useWorkspaceStore((state) => state.init)
  const updateSettings = useWorkspaceStore((state) => state.updateSettings)
  const resetSettings = useWorkspaceStore((state) => state.resetSettings)
  const restoreBackup = useWorkspaceStore((state) => state.restoreBackup)
  const clearData = useWorkspaceStore((state) => state.clearData)
  const exportBackup = useWorkspaceStore((state) => state.exportBackup)
  const dismissCorruptBackup = useWorkspaceStore((state) => state.dismissCorruptBackup)
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)
  const resolvedTheme = useWorkspaceStore((state) => state.resolvedTheme)

  const apis = useApisStore((state) => state.apis)
  const endpointsByApi = useApisStore((state) => state.endpointsByApi)
  const initApis = useApisStore((state) => state.init)
  const refreshApis = useApisStore((state) => state.refreshList)

  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const selectionFileRef = useRef<HTMLInputElement>(null)

  const [resetPrefsOpen, setResetPrefsOpen] = useState(false)
  const [resetPrefsLoading, setResetPrefsLoading] = useState(false)
  const [confirmClear, setConfirmClear] = useState<ClearDataScope | null>(null)
  const [clearing, setClearing] = useState(false)
  const [restorePending, setRestorePending] = useState<RestorePending | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [encryptedExportOpen, setEncryptedExportOpen] = useState(false)
  const [encryptedExportPassword, setEncryptedExportPassword] = useState('')
  const [encryptedExportPassword2, setEncryptedExportPassword2] = useState('')
  const [encryptedExportError, setEncryptedExportError] = useState<string | null>(null)
  const [encryptedExportBusy, setEncryptedExportBusy] = useState(false)
  const [encryptedRestoreText, setEncryptedRestoreText] = useState<string | null>(null)
  const [encryptedRestorePassword, setEncryptedRestorePassword] = useState('')
  const [encryptedRestoreError, setEncryptedRestoreError] = useState<string | null>(null)
  const [encryptedRestoreBusy, setEncryptedRestoreBusy] = useState(false)
  const [selectionOpen, setSelectionOpen] = useState(false)
  const [selectionLoading, setSelectionLoading] = useState(false)
  const [selectionGroups, setSelectionGroups] = useState<SelectionGroup[]>([])
  const [selected, setSelected] = useState<SelectionState>(emptySelection)

  useEffect(() => {
    void initWorkspace()
    void initApis()
    void refreshApis()
  }, [initWorkspace, initApis, refreshApis])

  const percent = useMemo(() => {
    if (!summary.limitBytes || summary.limitBytes <= 0) return 0
    return Math.min(100, Math.round((summary.usedBytes / summary.limitBytes) * 100))
  }, [summary])

  const syncOtherStores = useCallback(async () => {
    useEditorStore.getState().reset()
    resetPlaygroundStore()
    resetApisStore()
    await Promise.all([
      useApisStore.getState().refreshList(),
      usePlaygroundStore.getState().refreshLocalApis()
    ])
  }, [])

  const handlePreference = async (patch: Parameters<typeof updateSettings>[0]) => {
    const result = await updateSettings(patch)
    if (result.ok) toast(copy.saved, { tone: 'success' })
    else toast(copy.saveError, { tone: 'error' })
  }

  const handleResetPrefs = async () => {
    setResetPrefsLoading(true)
    const result = await resetSettings()
    setResetPrefsLoading(false)
    setResetPrefsOpen(false)
    if (result.ok) toast(prefsCopy.resetDone, { tone: 'success' })
    else toast(copy.saveError, { tone: 'error' })
  }

  const handleExport = () => {
    if (exporting) return
    setExporting(true)
    const result = exportBackup()
    if (!result.ok) {
      setExporting(false)
      toast(localCopy.exportError, { tone: 'error' })
      return
    }
    const filename = createBackupFilename(new Date(), 'backup')
    const ok = downloadTextFile(filename, result.value)
    setExporting(false)
    if (ok) {
      markBackupExported()
      toast(localCopy.exportDone, { tone: 'success', detail: filename })
    } else toast(localCopy.exportError, { tone: 'error' })
  }

  const handleCorruptDownload = () => {
    if (!corrupt) return
    const ok = downloadTextFile(
      createBackupFilename(new Date(), 'corrupt'),
      corrupt.raw,
      'application/json'
    )
    toast(ok ? localCopy.corruptDownloaded : localCopy.corruptDownloadError, {
      tone: ok ? 'success' : 'error'
    })
  }

  const handleCorruptDismiss = () => {
    dismissCorruptBackup()
    toast(localCopy.corruptDismissed, { tone: 'success' })
  }

  const prepareRestore = useCallback(
    (text: string): boolean => {
      const parsed = parseLocalState(text)
      if (!parsed.ok) {
        toast(`${localCopy.restoreInvalid} ${localizeMessage(parsed.message)}`, { tone: 'error' })
        return false
      }
      const endpoints = parsed.state.apis.reduce((total, api) => total + api.endpoints.length, 0)
      const preview = {
        nodes: parsed.state.nodes.length,
        templates: parsed.state.templates.length,
        requests: parsed.state.requests.length,
        environments: parsed.state.environments.length,
        apis: parsed.state.apis.length,
        endpoints
      }
      if (
        preview.nodes +
          preview.templates +
          preview.requests +
          preview.environments +
          preview.apis +
          preview.endpoints ===
        0
      ) {
        toast(localCopy.restoreEmpty, { tone: 'error' })
        return false
      }
      setRestorePending({ text, summary: preview })
      return true
    },
    [toast]
  )

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast(localCopy.restoreTooBig, { tone: 'error' })
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      toast(localCopy.restoreReadError, { tone: 'error' })
      return
    }
    if (isEncryptedBackup(text)) {
      setEncryptedRestorePassword('')
      setEncryptedRestoreError(null)
      setEncryptedRestoreText(text)
      return
    }
    prepareRestore(text)
  }

  const handleEncryptedExport = async () => {
    if (encryptedExportBusy) return
    if (encryptedExportPassword.length < 8) {
      setEncryptedExportError(localCopy.passwordTooShort)
      return
    }
    if (encryptedExportPassword !== encryptedExportPassword2) {
      setEncryptedExportError(localCopy.passwordMismatch)
      return
    }
    const backup = exportBackup()
    if (!backup.ok) {
      toast(localCopy.exportError, { tone: 'error' })
      return
    }
    setEncryptedExportBusy(true)
    setEncryptedExportError(null)
    const result = await encryptBackup(backup.value, encryptedExportPassword)
    setEncryptedExportBusy(false)
    if (!result.ok) {
      toast(localCopy.encryptedError, { tone: 'error' })
      return
    }
    const filename = createBackupFilename(new Date(), 'backup-cifrado')
    const ok = downloadTextFile(filename, result.value)
    if (ok) {
      markBackupExported()
      setEncryptedExportOpen(false)
      setEncryptedExportPassword('')
      setEncryptedExportPassword2('')
      toast(localCopy.encryptedDone, { tone: 'success', detail: filename })
    } else {
      toast(localCopy.encryptedError, { tone: 'error' })
    }
  }

  const handleEncryptedRestore = async () => {
    if (!encryptedRestoreText || encryptedRestoreBusy) return
    setEncryptedRestoreBusy(true)
    setEncryptedRestoreError(null)
    const result = await decryptBackup(encryptedRestoreText, encryptedRestorePassword)
    setEncryptedRestoreBusy(false)
    if (!result.ok) {
      setEncryptedRestoreError(localCopy.encryptedWrong)
      return
    }
    setEncryptedRestoreText(null)
    setEncryptedRestorePassword('')
    prepareRestore(result.value)
  }

  const openSelectionDialog = async () => {
    setSelectionOpen(true)
    setSelectionLoading(true)
    setSelected(emptySelection())
    try {
      const adapter = getLocalAdapter()
      const [nodes, requests, environments, apis, templates] = await Promise.all([
        adapter.listNodes(),
        adapter.listRequests(),
        adapter.listEnvironments(),
        adapter.listApis(),
        adapter.listCustomTemplates()
      ])
      setSelectionGroups([
        {
          key: 'nodes',
          title: localCopy.nodes,
          items: nodes.map((node) => ({
            id: node.id,
            label: `${node.name} (${es.common.formats[node.format]})`
          }))
        },
        {
          key: 'requests',
          title: localCopy.requests,
          items: requests.map((request) => ({
            id: request.id,
            label: `${request.method} ${request.name}`
          }))
        },
        {
          key: 'environments',
          title: localCopy.environments,
          items: environments.map((environment) => ({
            id: environment.id,
            label: environment.name
          }))
        },
        {
          key: 'apis',
          title: localCopy.apis,
          items: apis.map((api) => ({ id: api.id, label: `${api.name} (${api.slug})` }))
        },
        {
          key: 'templates',
          title: localCopy.templates,
          items: templates.map((template) => ({ id: template.id, label: template.name }))
        }
      ])
    } finally {
      setSelectionLoading(false)
    }
  }

  const toggleSelected = (key: SelectionKey, id: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current[key])
      if (checked) next.add(id)
      else next.delete(id)
      return { ...current, [key]: next }
    })
  }

  const toggleSelectionGroup = (key: SelectionKey, ids: string[], checked: boolean) => {
    setSelected((current) => ({ ...current, [key]: new Set(checked ? ids : []) }))
  }

  const selectedCount = (Object.keys(selected) as SelectionKey[]).reduce(
    (total, key) => total + selected[key].size,
    0
  )

  const handleExportSelection = () => {
    try {
      const text = getLocalAdapter().exportProjectBundle({
        nodeIds: [...selected.nodes],
        requestIds: [...selected.requests],
        environmentIds: [...selected.environments],
        apiIds: [...selected.apis],
        templateIds: [...selected.templates]
      })
      const filename = createBackupFilename(new Date(), 'proyecto')
      const ok = downloadTextFile(filename, text)
      if (!ok) {
        toast(localCopy.selectionImportError, { tone: 'error' })
        return
      }
      setSelectionOpen(false)
      const bundle = JSON.parse(text) as {
        nodes: unknown[]
        requests: unknown[]
        environments: unknown[]
        apis: unknown[]
        templates: unknown[]
      }
      const summary = localCopy.selectionSummary
        .replace('{nodes}', String(bundle.nodes.length))
        .replace('{requests}', String(bundle.requests.length))
        .replace('{environments}', String(bundle.environments.length))
        .replace('{apis}', String(bundle.apis.length))
        .replace('{templates}', String(bundle.templates.length))
      toast(localCopy.selectionExported, { tone: 'success', detail: summary })
    } catch {
      toast(localCopy.selectionImportError, { tone: 'error' })
    }
  }

  const handleSelectionFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast(localCopy.restoreTooBig, { tone: 'error' })
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      toast(localCopy.restoreReadError, { tone: 'error' })
      return
    }
    try {
      const summary = await getLocalAdapter().importProjectBundle(text)
      await useWorkspaceStore.getState().refresh()
      await syncOtherStores()
      const detail = localCopy.selectionSummary
        .replace('{nodes}', String(summary.nodes))
        .replace('{requests}', String(summary.requests))
        .replace('{environments}', String(summary.environments))
        .replace('{apis}', String(summary.apis))
        .replace('{templates}', String(summary.templates))
      toast(localCopy.selectionImported, { tone: 'success', detail })
    } catch (error) {
      const quota =
        error && typeof error === 'object' && 'code' in error && error.code === 'quota_exceeded'
      toast(quota ? es.app.workspace.create.quotaError : localCopy.selectionImportError, {
        tone: 'error'
      })
    }
  }

  const handleDiagnostics = () => {
    const report = buildDiagnostics({
      version: APP_VERSION,
      language: settings.language,
      themePreference: settings.theme,
      resolvedTheme,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'desconocido',
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      summary,
      breakdown: { ...breakdown },
      backup: {
        changesSinceBackup: backup.changesSinceBackup,
        lastBackupAt: backup.lastBackupAt
      }
    })
    const filename = createBackupFilename(new Date(), 'diagnostico')
    const ok = downloadTextFile(filename, JSON.stringify(report, null, 2))
    toast(ok ? localCopy.diagnosticsDone : localCopy.diagnosticsError, {
      tone: ok ? 'success' : 'error',
      detail: filename
    })
  }

  const handleRestore = async () => {
    if (!restorePending) return
    setRestoring(true)
    const result = await restoreBackup(restorePending.text)
    if (result.ok) {
      await syncOtherStores()
    }
    setRestoring(false)
    setRestorePending(null)
    if (result.ok) toast(localCopy.restoreDone, { tone: 'success' })
    else
      toast(
        result.code === 'quota_exceeded'
          ? es.app.workspace.create.quotaError
          : localCopy.restoreError,
        { tone: 'error' }
      )
  }

  const handleClear = async () => {
    if (!confirmClear) return
    const scope = confirmClear
    setClearing(true)
    const result = await clearData(scope)
    if (result.ok) {
      await syncOtherStores()
    }
    setClearing(false)
    setConfirmClear(null)
    if (result.ok) toast(getClearCopy()[scope].done, { tone: 'success' })
    else toast(localCopy.deleteError, { tone: 'error' })
  }

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="ws-page st-page">
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="ws-page st-page">
        <EmptyState
          title={es.app.workspace.home.loadError}
          action={
            <Button variant="secondary" onClick={() => void initWorkspace()}>
              {es.app.workspace.home.retry}
            </Button>
          }
        />
      </div>
    )
  }

  const clearCopy = confirmClear ? getClearCopy()[confirmClear] : null

  return (
    <div className="ws-page st-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{copy.whisper}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
      </header>

      <div className="st-layout">
        {/* ─── Preferencias ─────────────────────────── */}
        <section className="ws-card st-section" aria-labelledby="st-prefs-title">
          <header className="st-section-head">
            <span className="st-section-icon" aria-hidden="true">
              <SlidersHorizontal size={17} />
            </span>
            <div>
              <h2 id="st-prefs-title">{prefsCopy.title}</h2>
              <p>{prefsCopy.text}</p>
            </div>
          </header>

          <div className="st-prefs-grid">
            <Select
              label={prefsCopy.defaultFormatLabel}
              hint={prefsCopy.defaultFormatHint}
              value={settings.defaultFormat}
              options={DEFAULT_FORMATS}
              onChange={(event) =>
                void handlePreference({ defaultFormat: event.target.value as FormatId })
              }
            />
            <Select
              label={prefsCopy.defaultViewLabel}
              hint={prefsCopy.defaultViewHint}
              value={settings.defaultEditorView}
              options={VIEW_OPTIONS}
              onChange={(event) =>
                void handlePreference({
                  defaultEditorView: event.target.value as WorkspaceEditorView
                })
              }
            />
            <Select
              label={prefsCopy.themeLabel}
              hint={prefsCopy.themeHint}
              value={settings.theme}
              options={THEME_OPTIONS}
              onChange={(event) =>
                void handlePreference({ theme: event.target.value as ThemePreference })
              }
            />
            <Select
              label={prefsCopy.languageLabel}
              hint={prefsCopy.languageHint}
              value={settings.language}
              options={LANGUAGE_OPTIONS}
              onChange={(event) =>
                void handlePreference({ language: event.target.value as AppLanguage })
              }
            />
          </div>

          <label className="st-toggle-row">
            <span className="st-toggle-copy">
              <strong>{prefsCopy.autoVersionsLabel}</strong>
              <span>{prefsCopy.autoVersionsHint}</span>
            </span>
            <input
              type="checkbox"
              className="st-switch"
              checked={settings.autoVersions}
              onChange={(event) => void handlePreference({ autoVersions: event.target.checked })}
            />
          </label>

          <label className="st-toggle-row">
            <span className="st-toggle-copy">
              <strong>{prefsCopy.reduceMotionLabel}</strong>
              <span>{prefsCopy.reduceMotionHint}</span>
            </span>
            <input
              type="checkbox"
              className="st-switch"
              checked={settings.reduceMotion}
              onChange={(event) => void handlePreference({ reduceMotion: event.target.checked })}
            />
          </label>

          <div className="st-shortcuts">
            <div className="st-subhead">
              <Keyboard size={15} aria-hidden="true" />
              <div>
                <h3>{prefsCopy.shortcutsTitle}</h3>
                <p>{prefsCopy.shortcutsText}</p>
              </div>
            </div>
            <ul className="st-shortcut-list">
              {prefsCopy.shortcuts.map((shortcut) => (
                <li key={shortcut.keys}>
                  <kbd>{shortcut.keys}</kbd>
                  <span>{shortcut.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="st-section-foot">
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcw size={14} aria-hidden="true" />}
              onClick={() => setResetPrefsOpen(true)}
            >
              {prefsCopy.reset}
            </Button>
          </div>
        </section>

        {/* ─── Almacenamiento local ─────────────────── */}
        <section className="ws-card st-section" aria-labelledby="st-local-title">
          <header className="st-section-head">
            <span className="st-section-icon" aria-hidden="true">
              <HardDrive size={17} />
            </span>
            <div>
              <h2 id="st-local-title">{localCopy.title}</h2>
              <p>{localCopy.text}</p>
            </div>
          </header>

          <div className="st-usage">
            <div className="st-usage-head">
              <span>{localCopy.usageTitle}</span>
              <strong>
                {formatBytes(summary.usedBytes)} / {formatBytes(summary.limitBytes)}
              </strong>
            </div>
            <div
              className="st-meter"
              role="progressbar"
              aria-label={localCopy.usageTitle}
              aria-valuemin={0}
              aria-valuemax={summary.limitBytes}
              aria-valuenow={summary.usedBytes}
            >
              <span
                className={`st-meter-fill${percent >= 100 ? ' is-full' : percent >= 85 ? ' is-near' : ''}`}
                style={{ width: `${Math.max(percent, 2)}%` }}
              />
            </div>
            <span className="st-usage-percent">{percent}%</span>
          </div>
          {percent >= 80 ? (
            <p className="st-usage-warn" role="status">
              {localCopy.usageWarn}
            </p>
          ) : null}

          <div className="st-metrics" aria-label={localCopy.summaryTitle}>
            {(
              [
                ['nodes', summary.nodes],
                ['templates', summary.templates],
                ['versions', summary.versions],
                ['requests', summary.requests],
                ['environments', summary.environments],
                ['apis', summary.apis],
                ['endpoints', summary.endpoints]
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="st-metric">
                <strong>{value}</strong>
                <span>{localCopy[key]}</span>
              </div>
            ))}
          </div>

          <div className="st-breakdown">
            <h3>{localCopy.breakdownTitle}</h3>
            <ul>
              {(
                [
                  'nodes',
                  'templates',
                  'versions',
                  'requests',
                  'environments',
                  'apis',
                  'settings'
                ] as const
              ).map((key) => (
                <li key={key}>
                  <span>{localCopy.breakdown[key]}</span>
                  <strong>{formatBytes(breakdown[key])}</strong>
                </li>
              ))}
            </ul>
          </div>

          <div className="st-guest-note">
            <div>
              <strong>{localCopy.guestTitle}</strong>
              <p>{localCopy.guestText}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={openAuthNotice}>
              {localCopy.connect}
            </Button>
          </div>

          {corrupt ? (
            <div className="st-corrupt" role="status">
              <div className="st-corrupt-head">
                <AlertTriangle size={16} aria-hidden="true" />
                <div>
                  <strong>{localCopy.corruptTitle}</strong>
                  <p>{localCopy.corruptText}</p>
                  <code className="st-corrupt-message">{corrupt.message}</code>
                </div>
              </div>
              <div className="st-row-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download size={14} aria-hidden="true" />}
                  onClick={handleCorruptDownload}
                >
                  {localCopy.corruptDownload}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleCorruptDismiss}>
                  {localCopy.corruptDismiss}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="st-backup-status" aria-label={localCopy.backupStatusTitle}>
            <div>
              <span>{localCopy.backupLast}</span>
              <strong>
                {backup.lastBackupAt ? formatDateTime(backup.lastBackupAt) : localCopy.backupNever}
              </strong>
            </div>
            <div>
              <span>{localCopy.backupChanges}</span>
              <strong>{backup.changesSinceBackup}</strong>
            </div>
            <p>{localCopy.backupReminderHint}</p>
          </div>

          <div className="st-subsection">
            <div className="st-subhead">
              <Database size={15} aria-hidden="true" />
              <div>
                <h3>{localCopy.backupTitle}</h3>
                <p>{localCopy.backupText}</p>
              </div>
            </div>
            <div className="st-row-actions">
              <Button
                variant="secondary"
                size="sm"
                icon={<Download size={14} aria-hidden="true" />}
                loading={exporting}
                onClick={handleExport}
              >
                {localCopy.export}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Upload size={14} aria-hidden="true" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {localCopy.restore}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label={localCopy.restore}
                onChange={(event) => void handleFileChange(event)}
              />
              <Button
                variant="secondary"
                size="sm"
                icon={<ShieldAlert size={14} aria-hidden="true" />}
                onClick={() => {
                  setEncryptedExportPassword('')
                  setEncryptedExportPassword2('')
                  setEncryptedExportError(null)
                  setEncryptedExportOpen(true)
                }}
              >
                {localCopy.encryptedExport}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<Download size={14} aria-hidden="true" />}
                onClick={handleDiagnostics}
              >
                {localCopy.diagnostics}
              </Button>
            </div>
            <p className="st-hint">{localCopy.restoreHint}</p>
          </div>

          <div className="st-subsection">
            <div className="st-subhead">
              <Upload size={15} aria-hidden="true" />
              <div>
                <h3>{localCopy.selectionTitle}</h3>
                <p>{localCopy.selectionText}</p>
              </div>
            </div>
            <div className="st-row-actions">
              <Button
                variant="secondary"
                size="sm"
                icon={<Download size={14} aria-hidden="true" />}
                onClick={() => void openSelectionDialog()}
              >
                {localCopy.exportSelection}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Upload size={14} aria-hidden="true" />}
                onClick={() => selectionFileRef.current?.click()}
              >
                {localCopy.importSelection}
              </Button>
              <input
                ref={selectionFileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label={localCopy.importSelection}
                onChange={(event) => void handleSelectionFileChange(event)}
              />
            </div>
          </div>

          <div className="st-subsection">
            <div className="st-subhead">
              <ShieldAlert size={15} aria-hidden="true" />
              <div>
                <h3>{localCopy.dataTitle}</h3>
                <p>{localCopy.dataText}</p>
              </div>
            </div>

            <ul className="st-data-list">
              <li className="st-data-row">
                <div>
                  <strong>{localCopy.nodes}</strong>
                  <p>{localCopy.nodesText}</p>
                  <span className="st-data-count">{countText(summary.nodes, 'nodes')}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  disabled={summary.nodes === 0}
                  onClick={() => setConfirmClear('nodes')}
                >
                  {localCopy.delete}
                </Button>
              </li>
              <li className="st-data-row">
                <div>
                  <strong>{localCopy.versionsTitle}</strong>
                  <p>{localCopy.versionsText}</p>
                  <span className="st-data-count">{countText(summary.versions, 'versions')}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  disabled={summary.versions === 0}
                  onClick={() => setConfirmClear('versions')}
                >
                  {localCopy.delete}
                </Button>
              </li>
              <li className="st-data-row">
                <div>
                  <strong>{localCopy.playgroundTitle}</strong>
                  <p>{localCopy.playgroundText}</p>
                  <span className="st-data-count">
                    {countText(summary.requests, 'requests')} ·{' '}
                    {countText(summary.environments, 'environments')}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  disabled={summary.requests === 0 && summary.environments === 0}
                  onClick={() => setConfirmClear('playground')}
                >
                  {localCopy.delete}
                </Button>
              </li>
              <li className="st-data-row">
                <div>
                  <strong>{localCopy.apisTitle}</strong>
                  <p>{localCopy.apisText}</p>
                  <span className="st-data-count">
                    {countText(summary.apis, 'apis')} · {countText(summary.endpoints, 'endpoints')}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  disabled={summary.apis === 0}
                  onClick={() => setConfirmClear('apis')}
                >
                  {localCopy.delete}
                </Button>
              </li>
              <li className="st-data-row">
                <div>
                  <strong>{localCopy.preferencesTitle}</strong>
                  <p>{localCopy.preferencesText}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setResetPrefsOpen(true)}>
                  {localCopy.resetShort}
                </Button>
              </li>
            </ul>

            <div className="st-danger">
              <div>
                <strong>{localCopy.clearAllTitle}</strong>
                <p>{localCopy.clearAllText}</p>
              </div>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 size={14} aria-hidden="true" />}
                onClick={() => setConfirmClear('all')}
              >
                {localCopy.clearAllButton}
              </Button>
            </div>
          </div>
        </section>

        {/* ─── Cuenta y sincronización ──────────────── */}
        <section className="ws-card st-section" aria-labelledby="st-account-title">
          <header className="st-section-head">
            <span className="st-section-icon" aria-hidden="true">
              <UserRound size={17} />
            </span>
            <div>
              <h2 id="st-account-title">{accountCopy.title}</h2>
              <p>{accountCopy.text}</p>
            </div>
          </header>

          <div className="st-account">
            <div className="st-account-status">
              <div>
                <span className="st-label">{accountCopy.statusLabel}</span>
                <div className="st-account-badges">
                  <Badge tone="neutral" dot>
                    {accountCopy.guestBadge}
                  </Badge>
                  <Badge tone="neutral">
                    <CloudOff size={12} aria-hidden="true" /> {accountCopy.syncOff}
                  </Badge>
                </div>
                <p>{accountCopy.guestText}</p>
              </div>
              <Button variant="primary" size="sm" onClick={openAuthNotice}>
                {accountCopy.connect}
              </Button>
            </div>

            <dl className="st-info-list">
              <div>
                <dt>{accountCopy.loginTitle}</dt>
                <dd>
                  <span>{accountCopy.loginDisabled}</span>
                  <Badge tone="neutral">{es.app.screens.comingSoon}</Badge>
                </dd>
              </div>
              <div>
                <dt>{accountCopy.logoutTitle}</dt>
                <dd>
                  <span>{accountCopy.logoutDisabled}</span>
                  <Badge tone="neutral">—</Badge>
                </dd>
              </div>
              <div>
                <dt>{accountCopy.syncTitle}</dt>
                <dd>
                  <span>{accountCopy.syncText}</span>
                </dd>
              </div>
            </dl>
            <p className="st-hint">{accountCopy.cloudNote}</p>
          </div>
        </section>

        {/* ─── APIs locales y credenciales ──────────── */}
        <section className="ws-card st-section" aria-labelledby="st-apis-title">
          <header className="st-section-head">
            <span className="st-section-icon" aria-hidden="true">
              <Braces size={17} />
            </span>
            <div>
              <h2 id="st-apis-title">{apisCopy.title}</h2>
              <p>{apisCopy.text}</p>
            </div>
          </header>

          {apis.length === 0 ? (
            <div className="st-apis-empty">
              <div>
                <strong>{apisCopy.emptyTitle}</strong>
                <p>{apisCopy.emptyText}</p>
              </div>
              <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/app/apis">
                {apisCopy.openApis}
              </Link>
            </div>
          ) : (
            <ul className="st-api-list">
              {apis.map((api) => {
                const endpoints = endpointsByApi[api.id] ?? []
                const lastRun = endpoints
                  .map((endpoint) => endpoint.lastRun)
                  .filter((run): run is NonNullable<typeof run> => Boolean(run))
                  .sort((a, b) => b.at.localeCompare(a.at))[0]
                return (
                  <li key={api.id} className="st-api-row">
                    <div className="st-api-info">
                      <strong>{api.name}</strong>
                      <code>/api/d/{api.slug}</code>
                      <span className="st-api-meta">
                        {countText(endpoints.length, 'endpoints')} ·{' '}
                        {lastRun
                          ? `${apisCopy.lastRun}: ${formatRunTime(lastRun.at)} · ${lastRun.status}`
                          : apisCopy.neverRun}
                      </span>
                    </div>
                    <Link className="ui-btn ui-btn--ghost ui-btn--sm" to={`/app/apis/${api.id}`}>
                      {apisCopy.openApi}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}

          <dl className="st-info-list">
            <div>
              <dt>{apisCopy.keysTitle}</dt>
              <dd>
                <span>{apisCopy.keysValue}</span>
                <Badge tone="neutral">{es.app.screens.comingSoon}</Badge>
              </dd>
            </div>
            <div>
              <dt>{apisCopy.secretsTitle}</dt>
              <dd>
                <span>{apisCopy.secretsValue}</span>
              </dd>
            </div>
          </dl>
          <p className="st-hint">{apisCopy.keysNote}</p>
        </section>
      </div>

      <ConfirmDialog
        open={resetPrefsOpen}
        title={prefsCopy.resetTitle}
        text={prefsCopy.resetText}
        confirmLabel={prefsCopy.resetConfirm}
        cancelLabel={es.common.cancel}
        tone="primary"
        loading={resetPrefsLoading}
        onConfirm={() => void handleResetPrefs()}
        onCancel={() => setResetPrefsOpen(false)}
      />

      <ConfirmDialog
        open={confirmClear !== null}
        title={clearCopy?.title ?? ''}
        text={clearCopy?.text ?? ''}
        confirmLabel={clearCopy?.confirm ?? ''}
        cancelLabel={es.common.cancel}
        loading={clearing}
        onConfirm={() => void handleClear()}
        onCancel={() => setConfirmClear(null)}
      />

      <ConfirmDialog
        open={restorePending !== null}
        title={localCopy.restoreTitle}
        text={
          restorePending
            ? `${localCopy.restoreText}\n\n${restoreSummaryText(restorePending.summary)}`
            : localCopy.restoreText
        }
        confirmLabel={localCopy.restoreConfirm}
        cancelLabel={es.common.cancel}
        tone="primary"
        loading={restoring}
        onConfirm={() => void handleRestore()}
        onCancel={() => setRestorePending(null)}
      />

      <Dialog
        open={selectionOpen}
        onClose={() => setSelectionOpen(false)}
        title={localCopy.selectionDialogTitle}
        description={localCopy.selectionDialogDescription}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectionOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={false}
              disabled={selectionLoading || selectedCount === 0}
              onClick={handleExportSelection}
            >
              {localCopy.exportSelection}
            </Button>
          </>
        }
      >
        <div className="st-selection">
          {selectionLoading ? (
            <p className="ws-loading">
              <span className="ws-loading-dot" aria-hidden="true" />
              {es.common.loading}
            </p>
          ) : selectionGroups.every((group) => group.items.length === 0) ? (
            <p className="st-hint">{localCopy.selectionEmpty}</p>
          ) : (
            selectionGroups
              .filter((group) => group.items.length > 0)
              .map((group) => {
                const selectedIds = selected[group.key]
                const allSelected =
                  group.items.length > 0 && group.items.every((item) => selectedIds.has(item.id))
                return (
                  <fieldset key={group.key} className="st-selection-group">
                    <legend>
                      <label className="st-selection-all">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(event) =>
                            toggleSelectionGroup(
                              group.key,
                              group.items.map((item) => item.id),
                              event.target.checked
                            )
                          }
                        />
                        <span>
                          {group.title} ({group.items.length})
                        </span>
                      </label>
                    </legend>
                    <div className="st-selection-items">
                      {group.items.map((item) => (
                        <label key={item.id} className="st-selection-item">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(item.id)}
                            onChange={(event) =>
                              toggleSelected(group.key, item.id, event.target.checked)
                            }
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )
              })
          )}
        </div>
      </Dialog>

      <Dialog
        open={encryptedExportOpen}
        onClose={() => {
          if (!encryptedExportBusy) setEncryptedExportOpen(false)
        }}
        title={localCopy.encryptedTitle}
        description={localCopy.encryptedText}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              disabled={encryptedExportBusy}
              onClick={() => setEncryptedExportOpen(false)}
            >
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={encryptedExportBusy}
              onClick={() => void handleEncryptedExport()}
            >
              {localCopy.encryptedExportConfirm}
            </Button>
          </>
        }
      >
        <Input
          label={localCopy.passwordLabel}
          type="password"
          autoComplete="new-password"
          value={encryptedExportPassword}
          onChange={(event) => setEncryptedExportPassword(event.target.value)}
        />
        <Input
          label={localCopy.passwordConfirmLabel}
          type="password"
          autoComplete="new-password"
          value={encryptedExportPassword2}
          onChange={(event) => setEncryptedExportPassword2(event.target.value)}
          hint={localCopy.passwordHint}
          error={encryptedExportError ?? undefined}
        />
      </Dialog>

      <Dialog
        open={encryptedRestoreText !== null}
        onClose={() => {
          if (!encryptedRestoreBusy) {
            setEncryptedRestoreText(null)
            setEncryptedRestorePassword('')
            setEncryptedRestoreError(null)
          }
        }}
        title={localCopy.encryptedRestoreTitle}
        description={localCopy.encryptedRestoreText}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              disabled={encryptedRestoreBusy}
              onClick={() => {
                setEncryptedRestoreText(null)
                setEncryptedRestorePassword('')
                setEncryptedRestoreError(null)
              }}
            >
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={encryptedRestoreBusy}
              onClick={() => void handleEncryptedRestore()}
            >
              {localCopy.encryptedRestoreConfirm}
            </Button>
          </>
        }
      >
        <Input
          label={localCopy.passwordLabel}
          type="password"
          autoComplete="current-password"
          value={encryptedRestorePassword}
          onChange={(event) => setEncryptedRestorePassword(event.target.value)}
          error={encryptedRestoreError ?? undefined}
        />
      </Dialog>
    </div>
  )
}
