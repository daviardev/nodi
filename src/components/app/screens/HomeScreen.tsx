import { es } from '@/i18n/es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

export function HomeScreen() {
  const copy = es.app.screens.home
  return <ScreenPlaceholder whisper={copy.whisper} title={copy.title} text={copy.text} />
}
