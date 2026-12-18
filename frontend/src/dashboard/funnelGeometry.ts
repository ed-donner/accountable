/** Band sizes for the sales funnel: centered bands narrowing with value, joined by tapers. */
import type { Stage } from '../lib/stages'

export const BAND_HEIGHT = 30
export const JOIN_HEIGHT = 12
export const LABEL_WIDTH = 92
export const VALUE_WIDTH = 112

export type FunnelBand = {
  stage: Stage
  value: number
  x: number
  y: number
  width: number
  /** The whole percent kept from the stage before, "–" after a $0 stage, null for the first. */
  kept: number | '–' | null
  /** Points of the faint taper down to the next band, if there is one. */
  taper: string | null
}

export function funnelGeometry(stages: { stage: Stage; value: number }[], width: number): FunnelBand[] {
  const inner = Math.max(width - LABEL_WIDTH - VALUE_WIDTH, 0)
  const center = LABEL_WIDTH + inner / 2
  const first = stages[0]?.value ?? 0
  const widthOf = (value: number) => (first > 0 ? (value / first) * inner : 0)

  return stages.map(({ stage, value }, i) => {
    const w = widthOf(value)
    const y = i * (BAND_HEIGHT + JOIN_HEIGHT)
    const next = stages[i + 1]
    const prev = stages[i - 1]
    let taper: string | null = null
    if (next) {
      const w2 = widthOf(next.value)
      const top = y + BAND_HEIGHT + 2
      const bottom = y + BAND_HEIGHT + JOIN_HEIGHT - 2
      taper = `${center - w / 2},${top} ${center + w / 2},${top} ${center + w2 / 2},${bottom} ${center - w2 / 2},${bottom}`
    }
    const kept = !prev ? null : prev.value > 0 ? Math.round((value / prev.value) * 100) : '–'
    return { stage, value, x: center - w / 2, y, width: w, kept, taper }
  })
}

export const funnelHeight = (count: number) => Math.max(count * (BAND_HEIGHT + JOIN_HEIGHT) - JOIN_HEIGHT, 0)
