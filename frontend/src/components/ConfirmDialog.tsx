import { useRef, type ReactNode } from 'react'
import { Dialog } from './Dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  effect: ReactNode
  onConfirm: () => void
  busy?: boolean
}

/** "Delete {name}?" with what happens to linked records (R14, R43). Focus starts on Cancel. */
export function ConfirmDialog({ open, onOpenChange, name, effect, onConfirm, busy }: Props) {
  const cancel = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${name}?`}
      description={effect}
      initialFocus={cancel}
    >
      <div className="dialog-foot">
        <button ref={cancel} type="button" className="btn ghost" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
          Delete
        </button>
      </div>
    </Dialog>
  )
}
