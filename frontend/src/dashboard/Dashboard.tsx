import { Plus } from 'lucide-react'
import { useDashboard } from '../api/queries'
import { PageHeader } from '../components/PageHeader'
import { QueryView } from '../components/states'
import { useDealForm } from '../deals/DealFormProvider'
import { formatDay } from '../lib/format'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { KeyFigures } from './KeyFigures'
import { RecentActivity } from './RecentActivity'
import { RevenueLineChart } from './RevenueLineChart'
import { WonDealsBarChart } from './WonDealsBarChart'

export function Dashboard() {
  const dashboard = useDashboard()
  const openDealForm = useDealForm()
  return (
    <>
      <PageHeader title="Tableau de bord" tagline={`Où en sont vos ventes au ${formatDay(new Date())}`}>
        <button className="button primary" type="button" onClick={() => openDealForm({})}>
          <Plus size={16} aria-hidden />
          Nouvelle affaire
        </button>
      </PageHeader>
      <QueryView query={dashboard}>
        {(data) => (
          <div className="dashboard">
            <KeyFigures figures={data.key_figures} />
            <RevenueLineChart months={data.months} />
            <WonDealsBarChart months={data.months} />
            <Funnel steps={data.funnel} />
            <FollowUps followUps={data.follow_ups} />
            <RecentActivity activities={data.recent_activities} />
          </div>
        )}
      </QueryView>
    </>
  )
}
