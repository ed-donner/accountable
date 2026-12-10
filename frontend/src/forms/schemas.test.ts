import { describe, expect, it } from 'vitest'
import { activitySchema, contactSchema, dealSchema, organizationSchema } from './schemas'

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => String(i.path[0]))

describe('organization form (R20, R24)', () => {
  it('needs a name', () =>
    expect(errorsOf(organizationSchema.safeParse({ name: ' ', website: '', industry: '', notes: '' }))).toEqual([
      'name',
    ]))
  it('checks the website when given', () => {
    expect(
      errorsOf(organizationSchema.safeParse({ name: 'A', website: 'not a site', industry: '', notes: '' })),
    ).toEqual(['website'])
    expect(organizationSchema.parse({ name: 'A', website: 'example.com', industry: '', notes: '' }).website).toBe(
      'example.com',
    )
  })
  it('sends blanks as null', () =>
    expect(organizationSchema.parse({ name: ' A ', website: '', industry: '', notes: '' })).toEqual({
      name: 'A',
      website: null,
      industry: null,
      notes: null,
    }))
})

describe('contact form (R21, R24)', () => {
  const base = { name: 'Priya', email: '', phone: '', job_title: '', organization_id: null, status: 'lead' as const }
  it('accepts the minimum', () => expect(contactSchema.safeParse(base).success).toBe(true))
  it('checks the email when given', () => {
    expect(errorsOf(contactSchema.safeParse({ ...base, email: 'priya@' }))).toEqual(['email'])
    expect(contactSchema.safeParse({ ...base, email: 'priya@shah.com' }).success).toBe(true)
  })
})

describe('deal form (R22, R24)', () => {
  const base = {
    name: 'Scanners',
    organization_id: null,
    contact_id: null,
    stage: 'new' as const,
    value: '48500',
    probability: '',
    close_date: '',
  }
  it('turns the value into a number and a blank probability into null', () => {
    expect(dealSchema.parse({ ...base, value: '48,500.50' })).toMatchObject({
      value: 48500.5,
      probability: null,
      close_date: null,
    })
  })
  it.each([
    [{ value: '' }, 'value'],
    [{ value: '-5' }, 'value'],
    [{ value: '1.234' }, 'value'],
    [{ probability: '101' }, 'probability'],
    [{ probability: '5.5' }, 'probability'],
    [{ name: '' }, 'name'],
  ])('rejects %o', (change, field) => expect(errorsOf(dealSchema.safeParse({ ...base, ...change }))).toEqual([field]))
})

describe('activity form (R23)', () => {
  it('needs a description and a time', () => {
    expect(
      errorsOf(activitySchema.safeParse({ type: 'call', description: ' ', occurred_at: '', follow_up_date: '' })),
    ).toEqual(['description', 'occurred_at'])
  })
  it('makes the follow-up optional', () => {
    expect(
      activitySchema.parse({ type: 'note', description: 'x', occurred_at: '2026-03-01T10:00', follow_up_date: '' })
        .follow_up_date,
    ).toBeNull()
  })
})
