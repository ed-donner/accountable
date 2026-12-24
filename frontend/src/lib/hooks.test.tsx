import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test } from 'vitest'
import { FormDialog, useRecordForm } from '../components/FormDialog'
import { show } from '../test/helpers'

function Window({ onClose }: { onClose: () => void }) {
  const record = useRecordForm({}, async () => {})
  return (
    <FormDialog title="Fenêtre" record={record} onClose={onClose}>
      {null}
    </FormDialog>
  )
}

/** Une page dont le bouton peut disparaître quand la fenêtre se ferme, comme une ligne supprimée. */
function Page({ keepOpener }: { keepOpener: boolean }) {
  const [step, setStep] = useState<'before' | 'open' | 'closed'>('before')
  return (
    <main tabIndex={-1}>
      {(step !== 'closed' || keepOpener) && (
        <button type="button" onClick={() => setStep('open')}>
          Ouvrir
        </button>
      )}
      {step === 'open' && <Window onClose={() => setStep('closed')} />}
    </main>
  )
}

const openThenClose = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }))
  await userEvent.keyboard('{Escape}')
}

test('à la fermeture, le focus revient au bouton qui a ouvert la fenêtre', async () => {
  show(<Page keepOpener />)
  await openThenClose()
  await expect.poll(() => document.activeElement).toBe(screen.getByRole('button', { name: 'Ouvrir' }))
})

test('si ce bouton a disparu, le focus va au contenu de la page', async () => {
  show(<Page keepOpener={false} />)
  await openThenClose()
  await expect.poll(() => document.activeElement).toBe(screen.getByRole('main'))
})
