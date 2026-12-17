import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { axisWidth, ChartTip, monthLabels } from './chartParts'
import { render } from '../test/render'

describe('chartParts', () => {
  test('names a month in full and by its letter', () => {
    expect(monthLabels('2026-12', 'en-US')).toEqual({ name: 'Dec 2026', letter: 'D' })
  })

  test('an axis is 52px for a short label and grows with a long one', () => {
    expect(axisWidth(['$999K', '$1.5M'])).toBe(52)
    expect(axisWidth(['999 mil US$', '1,5 M US$'])).toBeGreaterThan(52)
    expect(axisWidth(['999 mil US$'])).toBeLessThan(axisWidth(['999 mil millones US$']))
  })

  test('the tooltip shows only while active', () => {
    const { rerender } = render(
      <ChartTip active={false} title="Dec 2026">
        $5,000
      </ChartTip>,
    )
    expect(screen.queryByText('Dec 2026')).not.toBeInTheDocument()
    rerender(
      <ChartTip active title="Dec 2026">
        $5,000
      </ChartTip>,
    )
    expect(screen.getByText('Dec 2026')).toBeInTheDocument()
    expect(screen.getByText('$5,000')).toBeInTheDocument()
  })
})
