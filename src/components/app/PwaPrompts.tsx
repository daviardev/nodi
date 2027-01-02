import { useEffect, useState } from 'react'
import { Download, RefreshCw, WifiOff } from 'lucide-react'
import { es } from '@/i18n/app-es'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const copy = es.app.pwa

export function PwaPrompts() {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  )
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)

  useEffect(() => {
    const onOnline = () => setOffline(false)
    const onOffline = () => setOffline(true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    const onInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let disposed = false
    const onControllerChange = () => window.location.reload()
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
    const register = () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (disposed) return
          if (registration.waiting) setWaitingWorker(registration.waiting)
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing
            if (!installing) return
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setWaitingWorker(registration.waiting ?? installing)
              }
            })
          })
        })
        .catch(() => undefined)
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
    return () => {
      disposed = true
      window.removeEventListener('load', register)
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [])

  const update = () => {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' })
  }

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    try {
      await installEvent.userChoice
    } catch {
      /* el navegador puede no devolver elección */
    }
    setInstallEvent(null)
  }

  if (!offline && !waitingWorker && !installEvent) return null

  return (
    <div className="app-pwa-prompts" role="status" aria-live="polite">
      {offline ? (
        <div className="app-pwa-prompt app-pwa-prompt--offline">
          <WifiOff size={15} aria-hidden="true" />
          <span>{copy.offline}</span>
        </div>
      ) : null}
      {waitingWorker ? (
        <div className="app-pwa-prompt">
          <RefreshCw size={15} aria-hidden="true" />
          <span>{copy.updateAvailable}</span>
          <button type="button" className="app-pwa-action" onClick={update}>
            {copy.update}
          </button>
        </div>
      ) : null}
      {installEvent ? (
        <div className="app-pwa-prompt">
          <Download size={15} aria-hidden="true" />
          <span>{copy.installHint}</span>
          <button type="button" className="app-pwa-action" onClick={() => void install()}>
            {copy.install}
          </button>
          <button
            type="button"
            className="app-pwa-dismiss"
            aria-label={es.common.close}
            onClick={() => setInstallEvent(null)}
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  )
}
