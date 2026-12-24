import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { useDelete } from '../api/queries'
import { show } from '../test/helpers'
import { DeleteDialog } from './DeleteDialog'

function Example({ onClose }: { onClose: () => void }) {
  const mutation = useDelete('contacts')
  return (
    <DeleteDialog
      title="Supprimer Alice ?"
      consequence=""
      successMessage="Contact supprimé."
      id={1}
      mutation={mutation}
      onClose={onClose}
    />
  )
}

test('la fenêtre reste ouverte pendant la suppression, pour signaler un échec', async () => {
  let fail: (error: Error) => void = () => {}
  vi.stubGlobal('fetch', () => new Promise((_resolve, reject) => (fail = reject)))
  const onClose = vi.fn()
  show(<Example onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled()
  expect(onClose).not.toHaveBeenCalled()

  fail(new TypeError('coupure'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable ne répond pas.')
  await userEvent.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledOnce()
})
