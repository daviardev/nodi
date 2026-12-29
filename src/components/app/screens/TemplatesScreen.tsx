import { useEffect } from 'react'
import { es } from '@/i18n/es'
import { useWorkspaceStore } from '@/stores/workspace'
import { TemplateGallery } from '../TemplateGallery'

const copy = es.app.workspace.templates

export function TemplatesScreen() {
  const init = useWorkspaceStore((state) => state.init)

  useEffect(() => {
    void init()
  }, [init])

  return (
    <div className="ws-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{es.app.screens.templates.whisper}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
      </header>
      <TemplateGallery />
    </div>
  )
}
