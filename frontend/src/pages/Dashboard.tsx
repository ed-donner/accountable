import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus, Search } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { useDashboard } from '../api/hooks'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, Skeleton } from '../components/Skeleton'
import { DealFormDialog } from '../forms/DealForm'
import { Figures } from './dashboard/Figures'
import { FollowUps } from './dashboard/FollowUps'
import { Funnel } from './dashboard/Funnel'
import { PipelineStrip } from './dashboard/PipelineStrip'
import { RecentActivity } from './dashboard/RecentActivity'
import { WonLost } from './dashboard/WonLost'

/** Spec §5.5: header, pipeline strip, figures and revenue, then follow-ups and activity beside the funnel and won/lost. */
export function Dashboard() {
  const dash = useDashboard()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const month = dash.data ? format(parseISO(dash.data.today), 'MMM yyyy') : ''

  return (
    <>
      <PageHeader
        title={
          <>
            Dashboard <span className="sub">· {month}</span>
          </>
        }
        actions={
          <>
            <button type="button" className="btn dark" onClick={() => navigate('/contacts')}>
              <Search size={16} aria-hidden /> Find a contact
            </button>
            <button type="button" className="btn" onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden /> Add deal
            </button>
          </>
        }
      />
      {dash.isPending ? (
        <div className="stack" aria-busy="true" aria-label="Loading">
          <div className="strip">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} height={190} style={{ borderRadius: 16 }} />
            ))}
          </div>
          <Skeleton height={420} style={{ borderRadius: 16 }} />
        </div>
      ) : dash.isError ? (
        <ErrorPanel />
      ) : (
        <>
          <PipelineStrip stages={dash.data.stages} lateCount={dash.data.kpis.late_count} />
          <Figures data={dash.data} />
          <div className="grid cols-32" style={{ alignItems: 'start' }}>
            <div className="stack">
              <FollowUps overdue={dash.data.overdue} upcoming={dash.data.upcoming} today={dash.data.today} />
              <RecentActivity entries={dash.data.recent} />
            </div>
            <div className="stack">
              <Funnel funnel={dash.data.funnel} />
              <WonLost monthly={dash.data.monthly} />
            </div>
          </div>
        </>
      )}
      <DealFormDialog open={adding} onOpenChange={setAdding} />
    </>
  )
}
