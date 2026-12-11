import { useEffect, useRef, useState } from 'react'
import type { Dashboard } from '../api/types'
import { money, moneyCompact } from '../lib/format'
import { HEX, STAGE, STAGE_HEX } from '../lib/stages'
import { BAND_HEIGHT, funnelGeometry, funnelHeight, type FunnelBand } from './funnelGeometry'

/** The sales funnel: value of deals that reached each stage, as centered bands that fit their panel. */
export function Funnel({ funnel }: { funnel: Dashboard['funnel'] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<FunnelBand | null>(null)

  useEffect(() => {
    const element = box.current!
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    setWidth(element.clientWidth)
    return () => observer.disconnect()
  }, [])

  const bands = funnelGeometry(funnel, width)
  const summary = funnel.map((f) => `${STAGE[f.stage].label} ${money(f.value)}`).join(', ')

  return (
    <section className="panel" style={{ gridColumn: 'span 4' }}>
      <h2>Sales funnel</h2>
      <p className="sub">Value of deals that reached each stage</p>
      <div ref={box} className="funnel" data-testid="funnel">
        {width > 0 && (
          <svg width={width} height={funnelHeight(bands.length)} role="img" aria-label={`Sales funnel: ${summary}`}>
            {bands.map((b) => (
              <g key={b.stage} onMouseEnter={() => setHover(b)} onMouseLeave={() => setHover(null)} data-band={b.stage}>
                <rect x={0} y={b.y} width={width} height={BAND_HEIGHT} fill="transparent" />
                <rect x={b.x} y={b.y} width={b.width} height={BAND_HEIGHT} rx={5} fill={STAGE_HEX[b.stage]} />
                {b.taper && <polygon points={b.taper} fill={STAGE_HEX[b.stage]} opacity={0.25} />}
                <text x={0} y={b.y + 19} fontSize={13} fill={HEX.midnight} fontFamily="Instrument Sans">
                  {STAGE[b.stage].label}
                </text>
                <text
                  x={width}
                  y={b.y + (b.kept ? 13 : 19)}
                  textAnchor="end"
                  fontSize={12.5}
                  fontWeight={600}
                  fill={HEX.midnight}
                  fontFamily="JetBrains Mono"
                >
                  {moneyCompact(b.value)}
                </text>
                {b.kept && (
                  <text
                    x={width}
                    y={b.y + 27}
                    textAnchor="end"
                    fontSize={11}
                    fill={HEX.muted}
                    fontFamily="JetBrains Mono"
                  >
                    {b.kept}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )}
        {hover && (
          <div className="chart-tip funnel-tip" role="tooltip" style={{ top: hover.y + BAND_HEIGHT + 4 }}>
            <div className="chart-tip-title">{STAGE[hover.stage].label}</div>
            <span className="mono">{money(hover.value)}</span> reached this stage
            {hover.kept && hover.kept !== '–' && <div className="muted">{hover.kept} from the stage before</div>}
          </div>
        )}
        <table className="sr-only">
          <caption>Value of deals that reached each stage</caption>
          <tbody>
            {funnel.map((f) => (
              <tr key={f.stage}>
                <th scope="row">{STAGE[f.stage].label}</th>
                <td>{money(f.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
