import * as Dialog from '@radix-ui/react-dialog'
import { useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { toast } from 'sonner'
import { useReturnFocus } from './useReturnFocus'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  submitLabel?: string
  successMessage: string
  /** Validates and saves. Return false to stay open without saving (field errors are showing). */
  onSubmit: () => Promise<unknown> | false
  /** The field to focus on open. Radix focuses the first focusable element otherwise. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}

/** A dialog around a form. A failed save shows its message inside the form and keeps the dialog open. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  submitLabel = 'Save',
  successMessage,
  onSubmit,
  initialFocus,
  children,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const returnFocus = useReturnFocus()

  const change = (next: boolean) => {
    if (!next) setError(null)
    onOpenChange(next)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    const saving = onSubmit()
    if (saving === false) return
    setBusy(true)
    try {
      await saving
      change(false)
      toast(successMessage)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const focusInitialField = (event: Event) => {
    if (!initialFocus?.current) return
    event.preventDefault()
    initialFocus.current.focus()
  }

  return (
    <Dialog.Root open={open} onOpenChange={change}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="dialog"
          aria-describedby={undefined}
          onOpenAutoFocus={focusInitialField}
          onCloseAutoFocus={returnFocus}
        >
          <Dialog.Title>{title}</Dialog.Title>
          <form onSubmit={submit} noValidate>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            {children}
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button type="button" className="btn ghost">
                  Cancel
                </button>
              </Dialog.Close>
              <button type="submit" className="btn" disabled={busy}>
                {submitLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
