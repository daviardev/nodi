import apisCss from '@/styles/apis.css?url'
import { ensureStylesheet } from '@/lib/ensure-stylesheet'

ensureStylesheet(apisCss)

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Braces, Copy, Plus, Trash2, Upload, WandSparkles } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { apiSlugSchema, slugifyResource, type ApiProject } from '@/domain/api'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { useApisStore } from '@/stores/apis'

const copy = es.app.apis
const editorCopy = copy.editor

function formatRunTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'short' }).format(
      new Date(iso)
    )
  } catch {
    return iso
  }
}

function slugFromName(name: string): string {
  const base = slugifyResource(name)
  if (base.length >= 3) return base.slice(0, 40)
  return `${base}-api`.slice(0, 40)
}

function errorMessage(code: string): string {
  if (code === 'slug_taken') return copy.editor.errors.slug_taken
  if (code === 'quota_exceeded') return copy.editor.errors.quota_exceeded
  if (code === 'invalid_input') return copy.editor.errors.invalid_input
  return copy.editor.errors.unknown
}

export function ApisScreen() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { toast } = useToast()
  const status = useApisStore((state) => state.status)
  const loadError = useApisStore((state) => state.loadError)
  const apis = useApisStore((state) => state.apis)
  const endpointsByApi = useApisStore((state) => state.endpointsByApi)
  const nodes = useApisStore((state) => state.nodes)
  const init = useApisStore((state) => state.init)
  const refreshList = useApisStore((state) => state.refreshList)
  const createApi = useApisStore((state) => state.createApi)
  const deleteApi = useApisStore((state) => state.deleteApi)
  const duplicateApi = useApisStore((state) => state.duplicateApi)
  const importApi = useApisStore((state) => state.importApi)
  const generateCrud = useApisStore((state) => state.generateCrud)
  const importInputRef = useRef<HTMLInputElement>(null)

  const [newOpen, setNewOpen] = useState(false)
  const [crudOpen, setCrudOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiProject | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Formulario Nueva API
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  // Formulario Generar CRUD
  const [nodeId, setNodeId] = useState('')
  const [crudName, setCrudName] = useState('')
  const [crudSlug, setCrudSlug] = useState('')
  const [crudError, setCrudError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (searchParams.get('nuevo') === '1') {
      setNewOpen(true)
      setSearchParams({}, { replace: true })
    } else if (searchParams.get('crud') === '1') {
      setCrudOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (!newOpen) return
    setName('')
    setSlug('')
    setSlugEdited(false)
    setDescription('')
    setFormError(null)
  }, [newOpen])

  useEffect(() => {
    if (!crudOpen) return
    void refreshList()
    const first = nodes[0]?.id ?? ''
    setNodeId(first)
    setCrudError(null)
    setCrudName('')
    setCrudSlug('')
  }, [crudOpen])

  const selectedNode = useMemo(() => nodes.find((node) => node.id === nodeId), [nodes, nodeId])

  useEffect(() => {
    if (!selectedNode) return
    setCrudName(`${selectedNode.name} API`.slice(0, 80))
    setCrudSlug(slugFromName(`${selectedNode.name} API`))
  }, [selectedNode])

  const handleCreate = async () => {
    const trimmed = name.trim()
    if (trimmed.length === 0) {
      setFormError(copy.newApiSheet.nameRequired)
      return
    }
    const parsedSlug = apiSlugSchema.safeParse(slug.trim())
    if (!parsedSlug.success) {
      setFormError(copy.newApiSheet.slugInvalid)
      return
    }
    setFormError(null)
    setCreating(true)
    const result = await createApi({
      name: trimmed,
      slug: parsedSlug.data,
      description: description.trim()
    })
    setCreating(false)
    if (result.ok) {
      setNewOpen(false)
      navigate(`/app/apis/${result.value.id}`)
      return
    }
    setFormError(errorMessage(result.code))
  }

  const handleGenerate = async () => {
    if (!nodeId) {
      setCrudError(copy.crudSheet.noSelection)
      return
    }
    const parsedSlug = apiSlugSchema.safeParse(crudSlug.trim())
    if (!parsedSlug.success) {
      setCrudError(copy.newApiSheet.slugInvalid)
      return
    }
    setCrudError(null)
    setGenerating(true)
    const result = await generateCrud(nodeId, {
      name: crudName.trim() || undefined,
      slug: parsedSlug.data
    })
    setGenerating(false)
    if (result.ok) {
      setCrudOpen(false)
      navigate(`/app/apis/${result.value.id}`)
      return
    }
    setCrudError(errorMessage(result.code))
  }

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast(copy.importError, { tone: 'error' })
      return
    }
    try {
      const text = await file.text()
      const result = await importApi(text)
      if (result.ok) {
        toast(copy.imported, { tone: 'success' })
        navigate(`/app/apis/${result.value.id}`)
      } else {
        toast(`${copy.importError} ${localizeMessage(result.message)}`, { tone: 'error' })
      }
    } catch {
      toast(copy.importError, { tone: 'error' })
    }
  }

  const handleDuplicate = async (api: ApiProject) => {
    const result = await duplicateApi(api.id)
    if (result.ok) toast(copy.apiDuplicated, { tone: 'success' })
    else toast(errorMessage(result.code), { tone: 'error' })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteApi(deleteTarget.id)
    setDeleting(false)
    setDeleteTarget(null)
    if (result.ok) toast(copy.apiDeleted, { tone: 'success' })
    else toast(errorMessage(result.code), { tone: 'error' })
  }

  return (
    <div className="ws-page ap-page">
      <header className="ws-page-head ap-page-head">
        <div>
          <span className="ws-whisper">{copy.whisper}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
        <div className="ap-head-actions">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              void handleImportFile(file)
            }}
          />
          <Button
            variant="ghost"
            icon={<Upload size={15} aria-hidden="true" />}
            onClick={() => importInputRef.current?.click()}
          >
            {copy.importApi}
          </Button>
          <Button
            variant="secondary"
            icon={<WandSparkles size={15} aria-hidden="true" />}
            onClick={() => setCrudOpen(true)}
          >
            {copy.generateCrud}
          </Button>
          <Button
            variant="primary"
            icon={<Plus size={15} aria-hidden="true" />}
            onClick={() => setNewOpen(true)}
          >
            {copy.newApi}
          </Button>
        </div>
      </header>

      {status === 'idle' || status === 'loading' ? (
        <p className="ws-card ws-loading" aria-live="polite">
          <span className="ws-loading-dot" aria-hidden="true" />
          {copy.loading}
        </p>
      ) : status === 'error' ? (
        <EmptyState
          title={loadError ?? copy.loadError}
          action={
            <Button variant="secondary" onClick={() => void refreshList()}>
              {copy.retry}
            </Button>
          }
        />
      ) : apis.length === 0 ? (
        <EmptyState
          className="ws-card"
          title={copy.emptyTitle}
          text={copy.emptyText}
          action={
            <div className="ap-empty-actions">
              <Button
                variant="primary"
                icon={<Plus size={15} aria-hidden="true" />}
                onClick={() => setNewOpen(true)}
              >
                {copy.newApi}
              </Button>
              <Button
                variant="secondary"
                icon={<WandSparkles size={15} aria-hidden="true" />}
                onClick={() => setCrudOpen(true)}
              >
                {copy.generateCrud}
              </Button>
            </div>
          }
        />
      ) : (
        <div className="ap-list">
          {apis.map((api) => (
            <article key={api.id} className="ws-card ap-card">
              <div className="ap-card-head">
                <div className="ap-card-title">
                  <span className="ap-card-icon" aria-hidden="true">
                    <Braces size={17} />
                  </span>
                  <div>
                    <h2>{api.name}</h2>
                    <p className="ap-card-slug">/api/d/{api.slug}</p>
                  </div>
                </div>
                <Badge tone="neutral">{copy.draft}</Badge>
              </div>
              {api.description ? <p className="ap-card-desc">{api.description}</p> : null}
              {(() => {
                const endpoints = endpointsByApi[api.id] ?? []
                return endpoints.length === 0 ? (
                  <p className="ap-card-no-endpoints">{editorCopy.emptyEndpointsTitle}</p>
                ) : (
                  <ul className="ap-card-endpoints">
                    {endpoints.map((endpoint) => (
                      <li key={endpoint.id}>
                        <button
                          type="button"
                          className="ap-card-endpoint"
                          title={copy.viewEndpoint}
                          onClick={() => navigate(`/app/apis/${api.id}?endpoint=${endpoint.id}`)}
                        >
                          <span className={`ap-method ap-method--${endpoint.method.toLowerCase()}`}>
                            {endpoint.method}
                          </span>
                          <span className="ap-card-endpoint-name">{endpoint.name}</span>
                          <code>{endpoint.path}</code>
                          <small>
                            {endpoint.lastRun
                              ? `${copy.lastRun}: ${formatRunTime(endpoint.lastRun.at)} · ${endpoint.lastRun.status}`
                              : copy.neverRun}
                          </small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              })()}
              <div className="ap-card-actions">
                <Button variant="primary" size="sm" onClick={() => navigate(`/app/apis/${api.id}`)}>
                  {copy.open}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Copy size={14} aria-hidden="true" />}
                  onClick={() => void handleDuplicate(api)}
                >
                  {copy.duplicate}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  onClick={() => setDeleteTarget(api)}
                >
                  {copy.delete}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Sheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title={copy.newApiSheet.title}
        description={copy.newApiSheet.description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setNewOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button variant="primary" loading={creating} onClick={() => void handleCreate()}>
              {creating ? copy.newApiSheet.creating : copy.newApiSheet.submit}
            </Button>
          </>
        }
      >
        <form
          className="ap-form"
          onSubmit={(event) => {
            event.preventDefault()
            void handleCreate()
          }}
        >
          <Input
            label={copy.newApiSheet.nameLabel}
            placeholder={copy.newApiSheet.namePlaceholder}
            value={name}
            autoFocus
            onChange={(event) => {
              const value = event.target.value
              setName(value)
              if (!slugEdited) setSlug(slugFromName(value))
            }}
          />
          <Input
            label={copy.newApiSheet.slugLabel}
            hint={copy.newApiSheet.slugHint}
            value={slug}
            onChange={(event) => {
              setSlugEdited(true)
              setSlug(event.target.value)
            }}
          />
          <Input
            label={copy.newApiSheet.descriptionLabel}
            placeholder={copy.newApiSheet.descriptionPlaceholder}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="ap-url-preview">
            <span>{copy.newApiSheet.urlLabel}</span>
            <code>/api/d/{slug || 'slug'}</code>
            <p>{copy.newApiSheet.urlHint}</p>
          </div>
          {formError ? (
            <p className="ap-form-error" role="alert">
              {formError}
            </p>
          ) : null}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      </Sheet>

      <Sheet
        open={crudOpen}
        onClose={() => setCrudOpen(false)}
        title={copy.crudSheet.title}
        description={copy.crudSheet.description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCrudOpen(false)}>
              {es.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={generating}
              disabled={nodes.length === 0}
              onClick={() => void handleGenerate()}
            >
              {generating ? copy.crudSheet.creating : copy.crudSheet.submit}
            </Button>
          </>
        }
      >
        {nodes.length === 0 ? (
          <p className="ap-form-empty">{copy.crudSheet.empty}</p>
        ) : (
          <form
            className="ap-form"
            onSubmit={(event) => {
              event.preventDefault()
              void handleGenerate()
            }}
          >
            <Select
              label={copy.crudSheet.selectLabel}
              value={nodeId}
              onChange={(event) => setNodeId(event.target.value)}
              options={nodes.map((node) => ({
                value: node.id,
                label: `${node.name} · ${node.format.toUpperCase()}`
              }))}
            />
            <Input
              label={copy.crudSheet.nameLabel}
              value={crudName}
              onChange={(event) => setCrudName(event.target.value)}
            />
            <Input
              label={copy.crudSheet.slugLabel}
              hint={copy.newApiSheet.slugHint}
              value={crudSlug}
              onChange={(event) => setCrudSlug(event.target.value)}
            />
            <div className="ap-url-preview">
              <span>{copy.newApiSheet.urlLabel}</span>
              <code>/api/d/{crudSlug || 'slug'}</code>
            </div>
            {crudError ? (
              <p className="ap-form-error" role="alert">
                {crudError}
              </p>
            ) : null}
            <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.deleteApiTitle}
        text={deleteTarget ? `«${deleteTarget.name}» — ${copy.deleteApiText}` : copy.deleteApiText}
        confirmLabel={copy.delete}
        cancelLabel={es.common.cancel}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
