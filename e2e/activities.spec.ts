import { test, expect } from './fixtures'
import { activityRow, addDaysTime, dateAt, followUpRow, logActivity, navigate, openForm, openRecord, save } from './helpers'

test('contact and deal activities, local due groups, and completion', async ({ page }) => {
  await page.goto('/')
  for (const [section, record, description] of [
    ['Contacts', 'Maya Chen', 'Contact browser note'],
    ['Deals', 'Inventory rollout', 'Deal browser note'],
  ]) {
    await openRecord(page, section, record)
    await logActivity(page, { description, type: 'Note', happened: addDaysTime(-2), due: dateAt(section === 'Contacts' ? -1 : 0) })
    await logActivity(page, { description: description + ' earlier', type: 'Call', happened: addDaysTime(-3), due: dateAt(9) })
    const timeline = page.getByRole('region', { name: 'Activity timeline' })
    const own = timeline.getByRole('listitem').filter({ hasText: description })
    await expect(own.nth(0)).not.toContainText('earlier')
    await expect(own.nth(1)).toContainText('earlier')
    const edit = await openForm(page, page.getByRole('button', { name: `Edit activity: ${description}`, exact: true }), 'Edit activity')
    await edit.getByLabel('Type', { exact: true }).selectOption('Email')
    await edit.getByLabel('Description').fill(description + ' edited')
    await save(edit)
    await expect(activityRow(page, description + ' edited')).toContainText('Email')
  }

  await navigate(page, 'Dashboard')
  await expect(followUpRow(page, 'Overdue', 'Contact browser note edited')).toBeVisible()
  await expect(followUpRow(page, 'Upcoming', 'Deal browser note edited')).toBeVisible()
  await expect(followUpRow(page, 'Upcoming', 'Deal browser note earlier')).toBeVisible()
  await expect(followUpRow(page, 'Upcoming', 'Contact browser note earlier')).toBeVisible()
  const complete = followUpRow(page, 'Overdue', 'Contact browser note edited')
  await complete.getByRole('button', { name: 'Mark done' }).click()
  await expect(complete).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByText('Contact browser note edited')).toBeVisible()

  await openRecord(page, 'Contacts', 'Maya Chen')
  await expect(activityRow(page, 'Contact browser note edited')).toContainText('Completed')
  for (const [section, record, description] of [
    ['Contacts', 'Maya Chen', 'Contact browser note earlier'],
    ['Deals', 'Inventory rollout', 'Deal browser note earlier'],
  ]) {
    await openRecord(page, section, record)
    const remove = await openForm(page, page.getByRole('button', { name: `Delete activity: ${description}` }), 'Delete activity?')
    await expect(remove).toContainText('activity and its follow-up')
    await remove.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(activityRow(page, description)).toHaveCount(0)
  }
  await navigate(page, 'Dashboard')
  await expect(followUpRow(page, 'Upcoming', 'Contact browser note earlier')).toHaveCount(0)
  await expect(followUpRow(page, 'Upcoming', 'Deal browser note earlier')).toHaveCount(0)
  await expect(followUpRow(page, 'Upcoming', 'Deal browser note edited')).toBeVisible()
})

test.describe('activity times across daylight-saving transitions', () => {
  test.use({ timezoneId: 'America/New_York' })

  test('rejects the spring gap and saves a corrected local time', async ({ page }) => {
    await page.goto('/contacts')
    await openRecord(page, 'Contacts', 'Maya Chen')
    const form = await openForm(page, page.getByRole('button', { name: 'Log activity' }), 'Log activity')
    const description = 'Note during the spring transition'
    const occurred = form.getByLabel('When it happened')
    await form.getByLabel('Description').fill(description)

    await occurred.fill('')
    await form.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(form.getByText('Enter the date and time the activity happened.')).toBeVisible()

    await occurred.fill('2025-03-09T02:30')
    await form.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(form.getByText('Choose a time that exists in your local timezone.')).toBeVisible()
    await expect(occurred).toHaveValue('2025-03-09T02:30')
    await expect(activityRow(page, description)).toHaveCount(0)

    await occurred.fill('2025-03-09T03:30:15')
    await save(form)
    await expect(activityRow(page, description).locator('time')).toHaveAttribute('datetime', '2025-03-09T07:30:15Z')

    const editor = await openForm(page, page.getByRole('button', { name: `Edit activity: ${description}` }), 'Edit activity')
    await editor.getByLabel('When it happened').fill('2025-03-09T01:59')
    await save(editor)
    await expect(activityRow(page, description).locator('time')).toHaveAttribute('datetime', '2025-03-09T06:59:00Z')
  })

  test('defaults to the current occurrence of a repeated hour and preserves it on edit', async ({ page }) => {
    const secondOccurrence = '2025-11-02T06:30:00Z'
    await page.clock.setFixedTime(new Date(secondOccurrence))
    await page.goto('/contacts')
    await openRecord(page, 'Contacts', 'Maya Chen')
    const description = 'Note during the second 1:30 AM'
    await logActivity(page, { description })
    await expect(activityRow(page, description).locator('time')).toHaveAttribute('datetime', secondOccurrence)

    const edited = 'Edited note during the second 1:30 AM'
    const editor = await openForm(page, page.getByRole('button', { name: `Edit activity: ${description}` }), 'Edit activity')
    await editor.getByLabel('Description').fill(edited)
    await editor.getByLabel('When it happened').fill('2025-11-02T01:30')
    await save(editor)
    await expect(activityRow(page, edited).locator('time')).toHaveAttribute('datetime', secondOccurrence)
  })
})
