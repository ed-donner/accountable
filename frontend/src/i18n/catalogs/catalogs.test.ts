import { describe, expect, test } from 'vitest'
import { LANGUAGES } from '../languages'
import type { Message } from '../translate'
import { CATALOGS } from './index'
import { en, type MessageKey } from './en'

const keys = Object.keys(en) as MessageKey[]
const forms = (message: Message) => (typeof message === 'string' ? [message] : [message.one, message.other])
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
const placeholdersOf = (message: Message) => [...new Set(forms(message).flatMap(placeholders))]

/** Words that are the same in a language as in English: names that are borrowed, or spelled alike. */
const SAME_AS_ENGLISH: Record<string, MessageKey[]> = {
  es: ['nav.pipeline', 'page.pipeline', 'pipeline.cardLabel'],
  fr: [
    ...['nav.contacts', 'page.contacts', 'column.contacts', 'count.contacts', 'nav.sections', 'common.actions'],
    ...['nav.pipeline', 'page.pipeline', 'field.type', 'field.description', 'field.happened_at', 'form.notes'],
    ...['activity.note', 'field.contact_id', 'pipeline.cardLabel'],
  ] as MessageKey[],
  de: [
    ...['nav.deals', 'page.deals', 'nav.pipeline', 'page.pipeline', 'status.lead', 'detail.details'],
    ...['dealList.name', 'field.name', 'field.status', 'field.website', 'menu.system', 'pipeline.cardLabel'],
  ] as MessageKey[],
  nl: [
    ...['nav.deals', 'page.deals', 'nav.pipeline', 'page.pipeline', 'status.lead', 'detail.details'],
    ...['field.type', 'field.status', 'field.contact_id', 'field.website', 'page.dashboard', 'column.openDeals'],
    ...['count.deals', 'pipeline.openPipeline', 'summary.openDeals', 'pipeline.cardLabel'],
  ] as MessageKey[],
}

describe.each(LANGUAGES.filter((l) => l.key !== 'en'))('the $name catalog', ({ key }) => {
  const catalog = CATALOGS[key]

  test('has exactly the keys English has', () => {
    expect(Object.keys(catalog).sort()).toEqual([...keys].sort())
  })

  test('each message has the same placeholders as English', () => {
    for (const k of keys) expect([k, placeholdersOf(catalog[k])]).toEqual([k, placeholdersOf(en[k])])
  })

  test('each message with a count has a form for one and a form for many', () => {
    for (const k of keys) expect([k, typeof catalog[k]]).toEqual([k, typeof en[k]])
  })

  test('no message is English, apart from a few words the languages share', () => {
    const same = keys.filter((k) => JSON.stringify(catalog[k]) === JSON.stringify(en[k]))
    expect(same.sort()).toEqual([...(SAME_AS_ENGLISH[key] ?? [])].sort())
  })

  test('no message ends with an exclamation mark', () => {
    for (const k of keys)
      for (const text of forms(catalog[k])) expect([k, text.trim().endsWith('!')]).toEqual([k, false])
  })

  test('no message is empty', () => {
    for (const k of keys) for (const text of forms(catalog[k])) expect([k, text.trim() === '']).toEqual([k, false])
  })
})

describe('the English catalog', () => {
  test('has no exclamation marks either', () => {
    for (const k of keys) for (const text of forms(en[k])) expect([k, text.trim().endsWith('!')]).toEqual([k, false])
  })
})
