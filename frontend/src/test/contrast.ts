/** WCAG contrast between colors written as `#rrggbb`, `#rgb` or `rgba(r, g, b, a)`. */

type Rgb = [number, number, number]
type Color = { rgb: Rgb; alpha: number }

export function parseColor(value: string): Color {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1]
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
    return { rgb: [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb, alpha: 1 }
  }
  const parts = value
    .match(/^rgba?\(([^)]+)\)$/)?.[1]
    .split(',')
    .map(Number)
  if (!parts) throw new Error(`Not a color: ${value}`)
  return { rgb: parts.slice(0, 3) as Rgb, alpha: parts[3] ?? 1 }
}

/** The color seen when `top` is painted over an opaque `bottom`. */
export const over = (top: Color, bottom: Rgb): Rgb =>
  top.rgb.map((c, i) => c * top.alpha + bottom[i] * (1 - top.alpha)) as Rgb

const channel = (c: number) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = ([r, g, b]: Rgb) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

export function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}
