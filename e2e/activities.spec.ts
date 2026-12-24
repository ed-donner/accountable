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
