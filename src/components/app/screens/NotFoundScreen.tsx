import { Link } from 'react-router'
import { es } from '@/i18n/app-es'
import { ScreenPlaceholder } from './ScreenPlaceholder'

export function NotFoundScreen() {
  const copy = es.app.notFound
  return (
    <ScreenPlaceholder whisper={copy.badge} title={copy.title} text={copy.text}>
      <Link to="/app" className="app-primary-btn">
        {copy.back}
      </Link>
    </ScreenPlaceholder>
  )
}
