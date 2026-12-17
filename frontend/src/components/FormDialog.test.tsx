import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { describe, expect, test, vi } from 'vitest'
import { ApiError } from '../api/client'
import { FormDialog } from './FormDialog'
import { render } from '../test/render'

vi.mock('sonner', () => ({ toast: vi.fn() }))

function setup(onSubmit: () => Promise<unknown>) {
  const onOpenChange = vi.fn()
  render(
    <FormDialog open onOpenChange={onOpenChange} title="New deal" successMessage="Deal saved" onSubmit={onSubmit}>
      <input aria-label="Name" />
    </FormDialog>,
  )
  return { user: userEvent.setup(), onOpenChange }
}

describe('FormDialog', () => {
  test('a failed save shows the message inside the form, stays open, and shows no toast', async () => {
    const { user, onOpenChange } = setup(() => Promise.reject(new ApiError('That organization doesn’t exist.', 400)))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('That organization doesn’t exist.')
    expect(screen.getByRole('dialog')).toContainElement(alert)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
  })

  test('a successful save closes and confirms', async () => {
    const { user, onOpenChange } = setup(() => Promise.resolve())
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(toast).toHaveBeenCalledWith('Deal saved')
  })
})
