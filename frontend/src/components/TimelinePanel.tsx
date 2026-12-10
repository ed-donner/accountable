import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTimeline } from '../api/hooks'
import { ActivityFormDialog } from './ActivityForm'
import { ErrorPanel, Skeleton } from './Skeleton'
import { Timeline } from './Timeline'

interface Props {
  kind: 'contacts' | 'deals' | 'organizations'
  id: number
  /** Contacts and deals can log activities; an organization's timeline only gathers them. */
  canLog: boolean
}

export function TimelinePanel({ kind, id, canLog }: Props) {
  const timeline = useTimeline(kind, id)
  const [logging, setLogging] = useState(false)
  const link = kind === 'contacts' ? { contact_id: id } : kind === 'deals' ? { deal_id: id } : {}
  const show =
    kind === 'contacts' ? { deal: true } : kind === 'deals' ? { contact: true } : { deal: true, contact: true }
  return (
    <section className="panel" aria-labelledby={`${kind}-timeline`}>
      <div className="panel-head">
        <h2 id={`${kind}-timeline`}>Timeline</h2>
        {canLog && (
          <button type="button" className="btn small" onClick={() => setLogging(true)}>
            <Plus size={14} aria-hidden /> Log activity
          </button>
        )}
      </div>
      {timeline.isPending ? (
        Array.from({ length: 5 }, (_, i) => <Skeleton key={i} height={44} style={{ margin: '12px 0' }} />)
      ) : timeline.isError ? (
        <ErrorPanel />
      ) : (
        <Timeline entries={timeline.data} show={show} onLog={canLog ? () => setLogging(true) : undefined} />
      )}
      {canLog && <ActivityFormDialog open={logging} onOpenChange={setLogging} link={link} />}
    </section>
  )
}
