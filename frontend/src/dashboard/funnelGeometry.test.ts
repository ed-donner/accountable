import { describe, expect, test } from 'vitest'
import { funnelGeometry, LABEL_WIDTH, VALUE_WIDTH } from './funnelGeometry'

const WIDTH = 388
const INNER = WIDTH - LABEL_WIDTH - VALUE_WIDTH
const stages = (...values: number[]) =>
  values.map((value, i) => ({ stage: (['new', 'qualified', 'proposal', 'negotiation', 'won'] as const)[i], value }))

describe('funnelGeometry', () => {
  test('bands are in proportion, the first is full width, and all are centered', () => {
    const bands = funnelGeometry(stages(1000, 500, 250), WIDTH)
    expect(bands.map((b) => b.width)).toEqual([INNER, INNER / 2, INNER / 4])
    const centers = bands.map((b) => b.x + b.width / 2)
    expect(new Set(centers)).toEqual(new Set([LABEL_WIDTH + INNER / 2]))
  })

  test('share kept after the first stage', () => {
    expect(funnelGeometry(stages(1000, 830, 415), WIDTH).map((b) => b.kept)).toEqual([null, '83% kept', '50% kept'])
  })

  test('all stages $0: zero widths, nothing NaN or Infinity', () => {
    const bands = funnelGeometry(stages(0, 0, 0, 0, 0), WIDTH)
    expect(bands.every((b) => b.width === 0)).toBe(true)
    const numbers = bands.flatMap((b) => [
      b.x,
      b.y,
      b.width,
      ...(b.taper ?? '').split(/[ ,]/).filter(Boolean).map(Number),
    ])
    expect(numbers.every(Number.isFinite)).toBe(true)
    expect(bands.slice(1).every((b) => b.kept === '–')).toBe(true)
  })

  test('a $0 stage followed by a non-zero one shows "–"', () => {
    expect(funnelGeometry(stages(1000, 0, 200), WIDTH).map((b) => b.kept)).toEqual([null, '0% kept', '–'])
  })
})
