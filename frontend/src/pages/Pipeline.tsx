import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useDeals } from '../api/hooks'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, Skeleton } from '../components/Skeleton'
import { DealFormDialog } from '../forms/DealForm'
import { openTotals } from '../lib/board'
import { formatMoney } from '../lib/format'
import type { StageId } from '../lib/stages'
import { Board } from './pipeline/Board'
import { useMoveDeal } from './pipeline/useMoveDeal'

export function Pipeline() {
  const deals = useDeals()
  const move = useMoveDeal()
  const [adding, setAdding] = useState<StageId | 'any' | null>(null)
  const t = openTotals(deals.data ?? [])

  return (
    <>
      <PageHeader
        title="Pipeline"
        actions={
          <>
            <div className="board-totals" aria-label="Open pipeline">
              <span>
                <span className="muted small">Open value</span>
                <span className="num" data-testid="board-value">
                  {formatMoney(t.value)}
                </span>
              </span>
              <span>
                <span className="muted small">Expected revenue</span>
                <span className="num" data-testid="board-expected">
                  {formatMoney(t.expected)}
                </span>
              </span>
            </div>
            <button type="button" className="btn" onClick={() => setAdding('any')}>
              <Plus size={16} aria-hidden /> Add deal
            </button>
          </>
        }
      />
      {deals.isPending ? (
        <div className="board">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={420} style={{ borderRadius: 16 }} />
          ))}
        </div>
      ) : deals.isError ? (
        <ErrorPanel />
      ) : (
        <Board deals={deals.data} onMove={(v) => move.mutate(v)} onAdd={setAdding} />
      )}
      <DealFormDialog
        open={adding !== null}
        onOpenChange={(o) => !o && setAdding(null)}
        fixedStage={adding && adding !== 'any' ? adding : undefined}
      />
    </>
  )
}
