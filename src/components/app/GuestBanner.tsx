import { Cloud } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace.home

const cloudEnabled = Boolean(
  import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY
)

export function GuestBanner() {
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)

  return (
    <section className="ws-guest-banner" aria-label={copy.guestTitle}>
      <span className="ws-guest-banner-icon" aria-hidden="true">
        <Cloud size={18} />
      </span>
      <div className="ws-guest-banner-text">
        <strong>{copy.guestTitle}</strong>
        <p>{copy.guestText}</p>
      </div>
      {cloudEnabled ? (
        <a className="ui-btn ui-btn--secondary ui-btn--sm" href="/auth/github?next=/app">
          {copy.connectGithub}
        </a>
      ) : (
        <Button variant="secondary" size="sm" onClick={openAuthNotice}>
          {copy.connectGithub}
        </Button>
      )}
    </section>
  )
}
