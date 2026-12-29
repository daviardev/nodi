import { es } from '@/i18n/es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

export function TemplatesScreen() {
  const copy = es.app.screens.templates
  return <ScreenPlaceholder whisper={copy.whisper} title={copy.title} text={copy.text} />
}
