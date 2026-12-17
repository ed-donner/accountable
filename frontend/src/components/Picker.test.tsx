import * as Dialog from '@radix-ui/react-dialog'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Picker, type PickerOption } from './Picker'
import { render } from '../test/render'

const options: PickerOption[] = [
  { id: 1, label: 'Sam Lee', hint: 'Acme' },
  { id: 2, label: 'Sam Lee', hint: 'Globex' },
  { id: 3, label: 'Jane Doe' },
]

function InDialog({ onChange, start = null }: { onChange: (id: number | null) => void; start?: number | null }) {
  const [value, setValue] = useState<number | null>(start)
  return (
    <Dialog.Root open>
      <Dialog.Content aria-describedby={undefined}>
        <Dialog.Title>Form</Dialog.Title>
        <Picker
          options={options}
          value={value}
          onChange={(id) => {
            setValue(id)
            onChange(id)
          }}
          placeholder="Choose a contact"
          noneLabel="No contact"
        />
      </Dialog.Content>
    </Dialog.Root>
  )
}

async function openPicker(start: number | null = null) {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<InDialog onChange={onChange} start={start} />)
  await user.click(screen.getByRole('button', { name: /Choose a contact|Jane Doe/ }))
  return { user, onChange }
}

describe('Picker', () => {
  test('typing filters the options by name', async () => {
    const { user } = await openPicker()
    await user.type(screen.getByPlaceholderText('Type to search'), 'jane')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Jane Doe'])
  })

  test('two people with the same name stay apart', async () => {
    const { user, onChange } = await openPicker()
    await user.type(screen.getByPlaceholderText('Type to search'), 'sam')
    const sams = screen.getAllByRole('option')
    expect(sams).toHaveLength(2)
    await user.hover(sams[1])
    expect(screen.getAllByRole('option').filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1)
    await user.click(sams[1])
    expect(onChange).toHaveBeenLastCalledWith(2)
  })

  test('"No contact" clears the field', async () => {
    const { user, onChange } = await openPicker(3)
    await user.click(screen.getByRole('option', { name: 'No contact' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByText('Choose a contact')).toBeInTheDocument()
  })

  test('the list is rendered inside the dialog', async () => {
    await openPicker()
    expect(screen.getByRole('dialog', { name: 'Form' })).toContainElement(screen.getByRole('listbox'))
  })
})
