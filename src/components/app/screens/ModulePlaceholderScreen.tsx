import { es } from '@/i18n/app-es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

type ModuleKey = 'playground' | 'apis' | 'github' | 'settings'

interface ModulePlaceholderScreenProps {
  screen: ModuleKey
}

export function ModulePlaceholderScreen({ screen }: ModulePlaceholderScreenProps) {
  const copy = es.app.screens[screen]
  return (
    <ScreenPlaceholder whisper={copy.whisper} title={copy.title} text={copy.text}>
      <span className="app-coming-soon">{es.app.screens.comingSoon}</span>
    </ScreenPlaceholder>
  )
}
