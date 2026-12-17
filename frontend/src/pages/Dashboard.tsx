import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useDashboard } from '../api/queries'
import { PageHeader } from '../components/PageHeader'
import { FollowUps } from '../dashboard/FollowUps'
import { Funnel } from '../dashboard/Funnel'
import { RecentActivity } from '../dashboard/RecentActivity'
import { RevenueChart } from '../dashboard/RevenueChart'
import { SummaryBand } from '../dashboard/SummaryBand'
import { WonLostChart } from '../dashboard/WonLostChart'
import '../dashboard/dashboard.css'
import { DealForm } from '../forms/DealForm'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'

export default function Dashboard() {
  const { t } = useT()
  const { formatLongToday } = useFormat()
  const { data } = useDashboard()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader title={t('page.dashboard')} subtitle={data && formatLongToday(data.today)}>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Plus size={16} /> {t('deal.new')}
        </button>
      </PageHeader>
      {data && (
        <>
          <SummaryBand summary={data.summary} stages={data.open_stages} />
          <div className="dash-grid">
            <RevenueChart months={data.months} />
            <WonLostChart months={data.months} />
            <FollowUps followUps={data.follow_ups} today={data.today} />
            <Funnel funnel={data.funnel} />
            <RecentActivity recent={data.recent} />
          </div>
        </>
      )}
      {adding && <DealForm open onOpenChange={() => setAdding(false)} />}
    </>
  )
}
