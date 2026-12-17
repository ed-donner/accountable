import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { toast } from 'sonner'
import { describe, expect, test, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'
import { render } from '../test/render'

vi.mock('sonner', () => ({ toast: vi.fn() }))

function Opener({ onConfirm }: { onConfirm: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Remove
      </button>
      {open && (
        <ConfirmDialog
          open
          onOpenChange={setOpen}
          title="Delete note"
          message="Delete this note?"
          onConfirm={onConfirm}
        />
      )}
    </>
  )
}

function setup(onConfirm: () => Promise<unknown>) {
  const user = userEvent.setup()
  render(<Opener onConfirm={onConfirm} />)
  return user
}

describe('ConfirmDialog', () => {
  test('Cancel closes without deleting and returns focus to the opener', async () => {
    const onConfirm = vi.fn(() => Promise.resolve())
    const user = setup(onConfirm)
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByRole('alertdialog', { name: 'Delete note' })).toHaveTextContent('Delete this note?')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveFocus()
  })

  test('a delete with no success message closes quietly', async () => {
    const user = setup(() => Promise.resolve())
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(toast).not.toHaveBeenCalled()
  })

  test('an unexpected failure shows a generic message and stays open', async () => {
    const user = setup(() => Promise.reject('offline'))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again.')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})
