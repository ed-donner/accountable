import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderWithApp } from '../test/render'
import { ActivityFormBody } from './ActivityForm'

afterEach(() => vi.unstubAllGlobals())

describe('ActivityForm (R23, R50)', () => {
  it('needs a description, defaults the time to now, and makes the follow-up optional', async () => {
    const fetch = mockApi({ 'POST /activities': { id: 1 } })
    const onDone = vi.fn()
    renderWithApp(<ActivityFormBody link={{ deal_id: 7 }} onDone={onDone} />)
    expect((screen.getByLabelText(/When/) as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(await screen.findByText('Describe what happened')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()

    await userEvent.click(screen.getByText('Email'))
    await userEvent.type(screen.getByLabelText(/What happened/), 'Sent the proposal')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    const body = JSON.parse(String(fetch.mock.calls[0][1]!.body))
    expect(body).toMatchObject({ type: 'email', description: 'Sent the proposal', follow_up_date: null, deal_id: 7 })
  })
})
