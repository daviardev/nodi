import { Keyboard } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { es } from '@/i18n/app-es'

interface ShortcutsDialogProps {
  open: boolean
  onClose: () => void
}

const copy = es.app.settings.preferences

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.shortcutsTitle}
      description={copy.shortcutsText}
      size="md"
    >
      <ul className="shortcuts-dialog-list">
        {copy.shortcuts.map((shortcut) => (
          <li key={shortcut.keys}>
            <kbd>{shortcut.keys}</kbd>
            <span>{shortcut.label}</span>
          </li>
        ))}
      </ul>
      <p className="shortcuts-dialog-hint">
        <Keyboard size={14} aria-hidden="true" />
        <span>{es.app.palette.actions.shortcuts}</span>
      </p>
    </Dialog>
  )
}
