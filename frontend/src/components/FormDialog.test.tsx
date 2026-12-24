import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { ApiError } from '../api/client'
import { choose, show } from '../test/helpers'
import { FormDialog, useRecordForm } from './FormDialog'
import { DateField, SelectField, TextField } from './fields'

const defaults = { name: 'Entrepôt', close_date: '', organization_id: '', value: '' }

function Example({ save, onClose = vi.fn() }: { save: () => Promise<void>; onClose?: () => void }) {
  const record = useRecordForm(defaults, save)
  const { form } = record
  return (
    <FormDialog title="Exemple" record={record} onClose={onClose}>
      <TextField form={form} name="name" label="Nom" />
      <TextField form={form} name="value" label="Valeur" suffix="€" />
      <DateField form={form} name="close_date" label="Conclusion prévue" />
      <SelectField
        form={form}
        name="organization_id"
        label="Organisation"
        noneLabel="Aucune"
        groups={[{ label: 'Clients', options: [{ value: '3', label: 'Novalys' }] }]}
      />
    </FormDialog>
  )
}
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
const refuse = (errors: Record<string, string>) => vi.fn().mockRejectedValue(new ApiError(422, errors))

test('une date incomplète est signalée et rien n’est enregistré', async () => {
  const save = vi.fn()
  show(<Example save={save} />)
  const date = screen.getByLabelText('Conclusion prévue')
  // jsdom ne sait pas taper une moitié de date.
  Object.defineProperty(date, 'validity', { value: { badInput: true } })
  await submit()
  expect(date).toHaveAccessibleDescription('Indiquez une date valide.')
  expect(save).not.toHaveBeenCalled()
})

test('une erreur sans champ dans le formulaire s’affiche dans la fenêtre', async () => {
  show(<Example save={refuse({ name: 'Saisissez un nom.', request: 'La demande est invalide.' })} />)
  await submit()
  expect(await screen.findByRole('alert')).toHaveTextContent('La demande est invalide.')
  expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription('Saisissez un nom.')
})

test('une liste de choix signale son erreur', async () => {
  show(<Example save={refuse({ organization_id: 'Choisissez une organisation de la liste.' })} />)
  await submit()
  const list = screen.getByRole('combobox', { name: 'Organisation' })
  expect(list).toHaveAccessibleDescription('Choisissez une organisation de la liste.')
  expect(list).toBeInvalid()
})

test('un choix peut être fait, puis retiré', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  show(<Example save={save} />)
  await choose('Organisation', 'Novalys')
  await submit()
  expect(save).toHaveBeenLastCalledWith({ ...defaults, organization_id: '3' }, defaults)
  await choose('Organisation', 'Aucune')
  await submit()
  expect(save).toHaveBeenLastCalledWith(defaults, defaults)
})

test('un clic à côté de la fenêtre ne la ferme pas, le bouton Fermer oui', async () => {
  const onClose = vi.fn()
  show(<Example save={vi.fn()} onClose={onClose} />)
  await userEvent.click(document.querySelector('.overlay')!)
  expect(onClose).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Fermer' }))
  expect(onClose).toHaveBeenCalledOnce()
})
