import { Link, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { es } from '@/i18n/es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

export function NodeEditorScreen() {
  const { id } = useParams<{ id: string }>()
  const copy = es.app.screens.nodeEditor
  return (
    <ScreenPlaceholder whisper={copy.whisper} title={copy.title} text={copy.text}>
      <div className="app-node-stub">
        <span>ID</span>
        <code>{id ?? '—'}</code>
      </div>
      <Link to="/app/nodos" className="app-ghost-btn">
        <ArrowLeft size={15} aria-hidden="true" />
        {copy.back}
      </Link>
    </ScreenPlaceholder>
  )
}
