import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { type FormEvent, type ReactNode, useState } from 'react'
import { type DefaultValues, type FieldValues, type Path, type UseFormReturn, useForm } from 'react-hook-form'
import { ApiError } from '../api/client'
import { useReturnFocus } from '../lib/hooks'

/**
 * Un formulaire validé par le backend. Ses erreurs sont placées près des champs du même nom,
 * et la saisie est conservée.
 *
 * `save` reçoit aussi les valeurs de départ, figées à l'ouverture : l'enregistrement affiché derrière
 * la fenêtre peut être rechargé entre-temps, par exemple après une modification dans un autre onglet.
 */
export function useRecordForm<Values extends FieldValues>(
  defaultValues: Values,
  save: (values: Values, initial: Values) => Promise<void>,
) {
  const [initial] = useState(defaultValues)
  const form = useForm<Values>({ defaultValues: initial as DefaultValues<Values> })
  const [formError, setFormError] = useState<string>()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const element = event.currentTarget
    setFormError(undefined)
    form.clearErrors()
    // Une date incomplète est lue comme vide : la signaler plutôt que de l'enregistrer ainsi.
    const incomplete = [...element.querySelectorAll('input')].find((input) => input.validity.badInput)
    if (incomplete) {
      form.setError(incomplete.name as Path<Values>, { message: 'Indiquez une date valide.' }, { shouldFocus: true })
      return
    }
    await form.handleSubmit(async (values) => {
      try {
        await save(values, initial)
      } catch (error) {
        const errors = error instanceof ApiError ? Object.entries(error.errors) : []
        const [near, elsewhere] = [
          errors.filter(([field]) => field in values),
          errors.filter(([field]) => !(field in values)),
        ]
        near.forEach(([field, message], index) =>
          form.setError(field as Path<Values>, { message }, { shouldFocus: index === 0 }),
        )
        if (elsewhere.length > 0) setFormError(elsewhere.map(([, message]) => message).join(' '))
        else if (near.length === 0) setFormError((error as Error).message)
      }
    })()
  }
  return { form, initial, submit, formError }
}

/** Seuls les champs modifiés, pour ne pas écraser les autres. */
export function changedFields<Values extends FieldValues>(values: Values, initial: Values): Partial<Values> {
  return Object.fromEntries(
    Object.entries(values).filter(([field, value]) => value !== initial[field]),
  ) as Partial<Values>
}

interface Props<Values extends FieldValues> {
  title: string
  record: { form: UseFormReturn<Values>; submit: (event: FormEvent<HTMLFormElement>) => void; formError?: string }
  onClose: () => void
  children: ReactNode
}

export function FormDialog<Values extends FieldValues>({ title, record, onClose, children }: Props<Values>) {
  const { isSubmitting } = record.form.formState
  const returnFocus = useReturnFocus()
  return (
    // Pendant l'enregistrement, la fenêtre reste ouverte : un échec doit pouvoir y être signalé.
    <Dialog.Root open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay">
          <Dialog.Content
            className="dialog"
            aria-describedby={undefined}
            onCloseAutoFocus={returnFocus}
            // Un clic à côté de la fenêtre ne doit pas effacer la saisie.
            onInteractOutside={(event) => event.preventDefault()}
          >
            <header>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Close className="icon-button" aria-label="Fermer" disabled={isSubmitting}>
                <X size={18} aria-hidden />
              </Dialog.Close>
            </header>
            <form noValidate onSubmit={record.submit}>
              <div className="form-grid">{children}</div>
              {record.formError && (
                <p className="error" role="alert">
                  {record.formError}
                </p>
              )}
              <footer>
                <Dialog.Close className="button" disabled={isSubmitting}>
                  Annuler
                </Dialog.Close>
                <button className="button primary" type="submit" disabled={isSubmitting}>
                  Enregistrer
                </button>
              </footer>
            </form>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
