import { describe, expect, test } from 'vitest'
import { contrast, over, parseColor } from '../test/contrast'
import { tokenValue } from '../test/tokens'

const dark = (name: string) => parseColor(tokenValue(name, 'dark'))
const ratio = (text: string, background: string) => contrast(dark(text).rgb, dark(background).rgb)

const TEXT: [string, string][] = [
  ['--ink', '--page'],
  ['--ink', '--panel'],
  ['--muted', '--page'],
  ['--muted', '--panel'],
  ['--ink', '--search-bg'],
  ['--muted', '--search-bg'],
  ['--ink', '--menu-bg'],
  ['--muted', '--menu-bg'],
  ['--sea-green-text', '--panel'],
  ['--marigold-text', '--panel'],
  ['--raspberry-text', '--panel'],
  ['--link', '--page'],
  ['--link', '--panel'],
  ['--on-fill', '--cerulean-fill'],
  ['--on-fill', '--raspberry-fill'],
  ['--on-fill', '--stage-negotiation'],
  ['--on-fill', '--midnight'],
  ['--midnight', '--sea-green'],
  ['--midnight', '--marigold'],
  ['--midnight', '--coral'],
  ['--midnight', '--sea-mist'],
  ['--sea-mist', '--midnight'],
  ['--toast-ink', '--toast-bg'],
]

const LARGE_AND_ICONS: [string, string][] = [
  ['--focus', '--page'],
  ['--focus', '--panel'],
  ['--stage-negotiation', '--panel'],
]

describe('contrast', () => {
  test('matches known WCAG ratios', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1)
    expect(contrast(parseColor('#118AB2').rgb, parseColor('#fff').rgb)).toBeCloseTo(3.96, 2)
  })

  test.each(TEXT)('in dark mode, %s on %s is at least 4.5:1', (text, background) => {
    expect(ratio(text, background)).toBeGreaterThanOrEqual(4.5)
  })

  test.each(LARGE_AND_ICONS)('in dark mode, %s on %s is at least 3:1', (color, background) => {
    expect(ratio(color, background)).toBeGreaterThanOrEqual(3)
  })

  test('in dark mode, late text on the late tint over a panel is at least 4.5:1', () => {
    const tinted = over(dark('--late-tint'), dark('--panel').rgb)
    expect(contrast(dark('--raspberry-text').rgb, tinted)).toBeGreaterThanOrEqual(4.5)
  })
})
