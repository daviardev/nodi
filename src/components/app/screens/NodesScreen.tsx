import { es } from '@/i18n/es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

export function NodesScreen() {
  const copy = es.app.screens.nodes
  return <ScreenPlaceholder whisper={copy.whisper} title={copy.title} text={copy.text} />
}
