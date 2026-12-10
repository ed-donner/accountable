import { describe, expect, it } from 'vitest'
import { STAGE_COLORS, STAGE_IDS, STATUS_COLORS, STATUS_IDS } from './stages'

describe('stage and status colours (§5.1)', () => {
  it('gives every stage its brand colour', () => {
    expect(STAGE_IDS.map((s) => STAGE_COLORS[s].bg)).toEqual([
      '#CDD8DB',
      '#FFC145',
      '#F78C6B',
      '#118AB2',
      '#06D6A0',
      '#A8BAC0',
    ])
  })
  it('uses white text only on Cerulean', () => {
    expect(STAGE_IDS.filter((s) => STAGE_COLORS[s].fg === '#FFFFFF')).toEqual(['negotiation'])
  })
  it('keeps Raspberry out of the stage colours', () => {
    expect(Object.values(STAGE_COLORS).map((c) => c.bg)).not.toContain('#EF476F')
  })
  it('colours statuses: Lead Cerulean, Qualified Marigold, Customer Sea Green', () => {
    expect(STATUS_IDS.map((s) => STATUS_COLORS[s].bg)).toEqual(['#118AB2', '#FFC145', '#06D6A0'])
  })
})
