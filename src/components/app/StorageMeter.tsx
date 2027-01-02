import { HardDrive } from 'lucide-react'
import { es } from '@/i18n/app-es'
import { formatBytes } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace.home

export function StorageMeter() {
  const usage = useWorkspaceStore((state) => state.usage)
  const limit = usage.limitBytes
  const ratio = limit && limit > 0 ? Math.min(1, usage.usedBytes / limit) : 0
  const percent = Math.round(ratio * 100)
  const tone = percent >= 100 ? 'is-full' : percent >= 85 ? 'is-near' : ''

  return (
    <section className={`ws-card ws-storage ${tone}`} aria-labelledby="ws-storage-title">
      <div className="ws-card-head">
        <span className="ws-card-icon">
          <HardDrive size={16} aria-hidden="true" />
        </span>
        <h2 id="ws-storage-title">{copy.storageTitle}</h2>
      </div>
      <div
        className="ws-meter"
        role="progressbar"
        aria-label={copy.storageTitle}
        aria-valuemin={0}
        aria-valuemax={limit ?? 100}
        aria-valuenow={usage.usedBytes}
      >
        <span className="ws-meter-fill" style={{ width: `${Math.max(percent, 2)}%` }} />
      </div>
      <p className="ws-storage-usage">
        <span>
          <strong>{formatBytes(usage.usedBytes)}</strong> / {limit ? formatBytes(limit) : '∞'}
        </span>
        <span className="ws-storage-percent">{percent}%</span>
      </p>
      <p className="ws-storage-hint">{copy.storageHint}</p>
    </section>
  )
}
