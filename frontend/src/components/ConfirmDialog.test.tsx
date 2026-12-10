import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog'
import { contactEffect, dealEffect, organizationEffect } from '../lib/impact'

describe('ConfirmDialog (R14, R43)', () => {
  it('names the record, states the effect and starts on Cancel', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ConfirmDialog
        open
        name="Northwind Traders"
        effect={organizationEffect({ contacts: 4, deals: 3 })}
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Delete Northwind Traders?' })).toBeInTheDocument()
    expect(screen.getByText('Its 4 contacts and 3 deals will be kept, with no organization.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})

describe('delete effect wording (R40–R43)', () => {
  it('organization', () => {
    expect(organizationEffect({ contacts: 1, deals: 0 })).toBe('Its 1 contact will be kept, with no organization.')
    expect(organizationEffect({ contacts: 0, deals: 0 })).toBe('It has no contacts or deals. This cannot be undone.')
  })
  it('contact', () => {
    expect(contactEffect({ activities_deleted: 5, activities_kept: 2, deals_unlinked: 1 })).toBe(
      "Their 5 activities will be deleted. 2 activities logged on deals will stay on those deals. The deal where they're the main contact will be kept, with no main contact.",
    )
  })
  it('deal', () => {
    expect(dealEffect({ activities: 1 })).toBe('Its 1 activity, including stage changes, will be deleted.')
  })
})
