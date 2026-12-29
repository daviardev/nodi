import { Link } from 'react-router'
import { Copy, FileText, Pencil, Trash2 } from 'lucide-react'
import type { NodeSummary } from '@/storage'
import { es } from '@/i18n/es'
import { formatDateTime } from '@/lib/format'
import { IconButton } from '@/components/ui/IconButton'

export interface NodeCardProps {
  node: NodeSummary
  onRename: (node: NodeSummary) => void
  onDuplicate: (node: NodeSummary) => void
  onDelete: (node: NodeSummary) => void
}

const copy = es.app.workspace.node

export function NodeCard({ node, onRename, onDuplicate, onDelete }: NodeCardProps) {
  return (
    <article className="ws-node-card">
      <Link
        to={`/app/nodos/${node.id}`}
        className="ws-node-main"
        aria-label={`${copy.open} ${node.name}`}
      >
        <span className="ws-node-icon" data-format={node.format}>
          <FileText size={17} aria-hidden="true" />
        </span>
        <span className="ws-node-info">
          <span className="ws-node-name">{node.name}</span>
          <span className="ws-node-meta">
            <span className="ws-format-pill" data-format={node.format}>
              <span className="ws-format-dot" aria-hidden="true" />
              {es.common.formats[node.format]}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={node.updatedAt}>{formatDateTime(node.updatedAt)}</time>
          </span>
        </span>
      </Link>
      <div className="ws-node-actions">
        <IconButton label={`${copy.rename} ${node.name}`} size="sm" onClick={() => onRename(node)}>
          <Pencil size={15} aria-hidden="true" />
        </IconButton>
        <IconButton
          label={`${copy.duplicate} ${node.name}`}
          size="sm"
          onClick={() => onDuplicate(node)}
        >
          <Copy size={15} aria-hidden="true" />
        </IconButton>
        <IconButton
          label={`${copy.delete} ${node.name}`}
          size="sm"
          variant="danger"
          onClick={() => onDelete(node)}
        >
          <Trash2 size={15} aria-hidden="true" />
        </IconButton>
      </div>
    </article>
  )
}
