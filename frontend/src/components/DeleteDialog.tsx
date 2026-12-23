import type { UseMutationResult } from '@tanstack/react-query'
import { AlertDialog } from 'radix-ui'
import { toast } from 'sonner'
import { useReturnFocus } from '../lib/hooks'

interface Props {
  /** « Supprimer Novalys ? » */
  title: string
  consequence: string
  /** « Organisation supprimée. » */
  successMessage: string
  id: number
  mutation: UseMutationResult<void, Error, number>
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteDialog({ title, consequence, successMessage, id, mutation, onClose, onDeleted }: Props) {
  const returnFocus = useReturnFocus()
  const confirm = async () => {
    try {
      await mutation.mutateAsync(id)
    } catch {
      return // le message d'erreur est affiché dans la fenêtre
    }
    toast(successMessage)
    onClose()
    onDeleted?.()
  }
  const close = () => {
    if (mutation.isPending) return // un échec doit pouvoir être signalé dans la fenêtre
    mutation.reset()
    onClose()
  }
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && close()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay">
          <AlertDialog.Content className="dialog narrow" onCloseAutoFocus={returnFocus}>
            <AlertDialog.Title>{title}</AlertDialog.Title>
            <AlertDialog.Description>{consequence}</AlertDialog.Description>
            {mutation.error && (
              <p className="error" role="alert">
                {mutation.error.message}
              </p>
            )}
            <footer>
              <AlertDialog.Cancel className="button" disabled={mutation.isPending}>
                Annuler
              </AlertDialog.Cancel>
              <button
                className="button danger"
                type="button"
                disabled={mutation.isPending}
                onClick={() => void confirm()}
              >
                Supprimer
              </button>
            </footer>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
