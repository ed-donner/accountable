import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorText } from '../i18n/errorText'
import { useT } from '../i18n/useT'
import { useReturnFocus } from './useReturnFocus'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  message: string
  /** A refused delete shows its message with only Close. */
  refused?: boolean
  successMessage?: string
  onConfirm?: () => Promise<unknown>
}

/** Asks before deleting, and says what happens to linked records. */
export function ConfirmDialog({ open, onOpenChange, title, message, refused, successMessage, onConfirm }: Props) {
  const { t } = useT()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const returnFocus = useReturnFocus()

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm?.()
      onOpenChange(false)
      if (successMessage) toast(successMessage)
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay" />
        <AlertDialog.Content className="dialog narrow" onCloseAutoFocus={returnFocus}>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description className="message">{message}</AlertDialog.Description>
          {error !== null && (
            <div className="form-error" role="alert">
              {errorText(error, t)}
            </div>
          )}
          <div className="dialog-actions">
            {refused ? (
              <AlertDialog.Cancel className="btn">{t('common.close')}</AlertDialog.Cancel>
            ) : (
              <>
                <AlertDialog.Cancel className="btn ghost">{t('common.cancel')}</AlertDialog.Cancel>
                <button type="button" className="btn danger" onClick={confirm} disabled={busy}>
                  {t('common.delete')}
                </button>
              </>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
