import { useEffect, useRef, useState } from 'react'
import type { Dashboard } from '../api/types'
import { fill } from '../i18n/fill'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { STAGE } from '../lib/stages'
import { BAND_HEIGHT, funnelGeometry, funnelHeight, type FunnelBand } from './funnelGeometry'

/** The sales funnel: value of deals that reached each stage, as centered bands that fit their panel. */
export function Funnel({ funnel }: { funnel: Dashboard['funnel'] }) {
  const { t } = useT()
  const { money, moneyCompact, percent } = useFormat()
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
  const keptText = (kept: number | '–') => (kept === '–' ? kept : t('funnel.kept', { percent: percent(kept / 100) }))
  const summary = funnel.map((f) => `${t(`stage.${f.stage}`)} ${money(f.value)}`).join(', ')

  return (
    <section className="panel" style={{ gridColumn: 'span 4' }}>
      <h2>{t('funnel.title')}</h2>
      <p className="sub">{t('funnel.sub')}</p>
      <div ref={box} className="funnel" data-testid="funnel">
        {width > 0 && (
          <svg width={width} height={funnelHeight(bands.length)} role="img" aria-label={t('funnel.label', { summary })}>
            {bands.map((b) => (
              <g key={b.stage} onMouseEnter={() => setHover(b)} onMouseLeave={() => setHover(null)} data-band={b.stage}>
                <rect x={0} y={b.y} width={width} height={BAND_HEIGHT} fill="transparent" />
                <rect x={b.x} y={b.y} width={b.width} height={BAND_HEIGHT} rx={5} fill={STAGE[b.stage].color} />
                {b.taper && <polygon points={b.taper} fill={STAGE[b.stage].color} opacity={0.25} />}
                <text x={0} y={b.y + 19} fontSize={13} fill="var(--ink)" fontFamily="Instrument Sans">
                  {t(`stage.${b.stage}`)}
                </text>
                <text
                  x={width}
                  y={b.y + (b.kept ? 13 : 19)}
                  textAnchor="end"
                  fontSize={12.5}
                  fontWeight={600}
                  fill="var(--ink)"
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
                    fill="var(--muted)"
                    fontFamily="JetBrains Mono"
                  >
                    {keptText(b.kept)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )}
        {hover && (
          <div className="chart-tip funnel-tip" role="tooltip" style={{ top: hover.y + BAND_HEIGHT + 4 }}>
            <div className="chart-tip-title">{t(`stage.${hover.stage}`)}</div>
            {fill(t('funnel.reached'), { value: <span className="mono">{money(hover.value)}</span> })}
            {typeof hover.kept === 'number' && (
              <div className="muted">{t('funnel.keptFromBefore', { percent: percent(hover.kept / 100) })}</div>
            )}
          </div>
        )}
        <table className="sr-only">
          <caption>{t('funnel.sub')}</caption>
          <tbody>
            {funnel.map((f) => (
              <tr key={f.stage}>
                <th scope="row">{t(`stage.${f.stage}`)}</th>
                <td>{money(f.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
