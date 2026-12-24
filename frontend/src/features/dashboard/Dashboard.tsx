import {
  CategoryScale, Chart as ChartJS, Filler, LineElement, LinearScale, PointElement, Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Line } from 'react-chartjs-2'
import { Link } from 'react-router-dom'
import { useResource } from '../../api'
import { LoadState, PageHeader } from '../../components/layout'
import { MoneyAmount } from '../../components/MoneyAmount'
import { AddRecord } from '../../components/RecordTable'
import { formatDate, formatLongDate, formatShortDate, formatShortTime, formatTime, useToday } from '../../dates'
import { ActivityIcon } from '../activities/Timeline'
import { completeFollowUp, ownerPath, type Activity } from '../activities/api'
import { money, openStages } from '../deals/api'
import type { DealTotals } from '../pipeline/api'
import type { DashboardData, WonMonth } from './api'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' })
const shortMonthFormat = new Intl.DateTimeFormat('en-US', { month: 'short' })
const compactDollars = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const axisDollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2,
})
const monthLabel = (month: string) => monthFormat.format(new Date(month + '-01T00:00:00'))
const shortMonthLabel = (month: string) => shortMonthFormat.format(new Date(month + '-01T00:00:00'))

function WonSales({ months }: { months: WonMonth[] }) {
  const [selected, setSelected] = useState<string>()
  const detail = months.find(({ month }) => month === selected) ?? months.at(-1)!
  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      y: {
        beginAtZero: true,
        suggestedMax: 100,
        ticks: {
          color: '#46636d',
          maxTicksLimit: 5,
          font: { family: 'JetBrains Mono', size: 10 },
          callback: (value) => {
            const amount = Number(value) / 100
            return amount >= 1000 ? '$' + compactDollars.format(amount) : axisDollars.format(amount)
          },
        },
        grid: { color: '#e4ecef' },
      },
      x: {
        offset: true,
        ticks: { color: '#46636d', maxRotation: 0, autoSkip: true, font: { family: 'JetBrains Mono', size: 10 } },
        grid: { display: false },
      },
    },
    onClick: (_event, elements) => {
      if (elements.length) setSelected(months[elements[0].index].month)
    },
    plugins: {
      tooltip: { callbacks: {
        label: ({ dataIndex }) => {
          const month = months[dataIndex]
          return `${money(month.value_cents)} · ${month.count} won`
        },
      } },
    },
  }
  const spansYears = months[0].month.slice(0, 4) !== months.at(-1)!.month.slice(0, 4)
  return <section className="panel dashboard-won" aria-labelledby="won-heading">
    <div className="panel-head">
      <h2 id="won-heading">Monthly Won sales</h2>
      <label className="chart-picker"><span className="sr-only">Won sales month</span>
        <select value={detail.month} onChange={(event) => setSelected(event.target.value)}>
          {months.map(({ month }) => <option key={month} value={month}>{monthLabel(month)}</option>)}
        </select>
      </label>
    </div>
    <div className="won-detail" aria-label="Selected month" role="status">
      <strong className="number">{money(detail.value_cents)}</strong>
      <span>{detail.count} {detail.count === 1 ? 'deal won' : 'deals won'}</span>
    </div>
    <div className="sales-chart">
      <Line role="img" aria-label="Won deal value by actual close month in USD" options={options} data={{
        labels: months.map(({ month }) => spansYears ? monthLabel(month) : shortMonthLabel(month)),
        datasets: [{
          data: months.map(({ value_cents }) => Number(value_cents)),
          borderColor: '#118ab2', backgroundColor: '#e1f2f8', fill: true,
          borderWidth: 3, pointRadius: months.map(({ month }) => month === detail.month ? 5 : 3.5),
          pointBackgroundColor: months.map(({ month }) => month === detail.month ? '#118ab2' : '#fff'),
          pointBorderColor: '#118ab2', pointBorderWidth: 2,
        }],
      }} />
    </div>
  </section>
}

function Funnel({ totals }: { totals: DealTotals }) {
  const max = Math.max(1, ...openStages.map((stage) => Number(totals.stages[stage].value_cents)))
  return <section className="panel dashboard-funnel" aria-labelledby="funnel-heading">
    <div className="panel-head"><h2 id="funnel-heading">Sales funnel</h2><span className="panel-note">Open deal value</span></div>
    <ul className="funnel-values">
      {openStages.map((stage, index) => {
        const value = totals.stages[stage].value_cents
        return <li key={stage} className={`stage-${index}`}>
          <div className="bar-label"><span>{stage}</span><strong className="number">{money(value)}</strong></div>
          <div className="bar-track" aria-hidden="true"><div style={{ width: `${Number(value) / max * 100}%` }} /></div>
        </li>
      })}
    </ul>
  </section>
}

function PipelineOverview({ totals }: { totals: DealTotals }) {
  return <section className="panel dashboard-overview" aria-labelledby="overview-heading">
    <div className="panel-head"><h2 id="overview-heading">Pipeline overview</h2><Link to="/pipeline">Open pipeline →</Link></div>
    <div className="stage-overview">
      {openStages.map((stage, index) => {
        const { count } = totals.stages[stage]
        return <div key={stage} className={`stage-step stage-${index}`}>
          <span>{stage}</span><span><strong className="number">{count}</strong> {count === 1 ? 'deal' : 'deals'}</span>
        </div>
      })}
    </div>
  </section>
}

function FollowUps({ activities, today, onDone }: { activities: Activity[]; today: string; onDone: (id: number) => void }) {
  const [pending, setPending] = useState<number>()
  const [error, setError] = useState('')
  const lock = useRef(false)
  const overdue = activities.filter((activity) => activity.follow_up_date! < today)
  const upcoming = activities.filter((activity) => activity.follow_up_date! >= today)

  async function markDone(activity: Activity) {
    if (lock.current) return
    lock.current = true
    setPending(activity.id)
    setError('')
    try {
      await completeFollowUp(activity)
      onDone(activity.id)
    } catch (failure) {
      setError((failure as Error).message)
    } finally {
      lock.current = false
      setPending(undefined)
    }
  }

  return <section className="panel dashboard-follow-ups" aria-labelledby="follow-ups-heading">
    <div className="panel-head"><h2 id="follow-ups-heading">Follow-ups</h2><span className="panel-note">{activities.length} open</span></div>
    {error && <p className="error" role="alert">{error}</p>}
    {[{ title: 'Overdue', rows: overdue }, { title: 'Upcoming', rows: upcoming }].map(({ title, rows }) =>
      <section key={title} className={`follow-up-group ${title.toLowerCase()}`} aria-label={title}>
        <h3>{title}</h3>
        {rows.length ? <ul>
          {rows.map((activity) => <li key={activity.id} className="task-row">
            <Link to={ownerPath(activity)} title={activity.description}><strong>{activity.description}</strong><span>{activity.owner_name}</span></Link>
            <time dateTime={activity.follow_up_date!} title={formatDate(activity.follow_up_date!)}>
              {activity.follow_up_date === today ? 'Today' : formatShortDate(activity.follow_up_date!, today)}
            </time>
            <button type="button" disabled={pending !== undefined} onClick={() => void markDone(activity)}
              aria-label={pending === activity.id ? 'Saving…' : 'Mark done'}>
              {pending === activity.id ? 'Saving…' : <><Check size={12} aria-hidden="true" /> Done</>}
            </button>
          </li>)}
        </ul> : <p className="empty">No {title.toLowerCase()} follow-ups.</p>}
      </section>)}
  </section>
}

function RecentActivity({ activities, today }: { activities: Activity[]; today: string }) {
  return <section className="panel dashboard-recent" aria-labelledby="recent-heading">
    <div className="panel-head"><h2 id="recent-heading">Recent activity</h2></div>
    {activities.length ? <ul className="recent-list" tabIndex={0} aria-label="Latest activity">
      {activities.map((activity) => <li key={activity.id}>
        <ActivityIcon type={activity.type} />
        <Link to={ownerPath(activity)}><strong>{activity.description}</strong><span>{activity.owner_name} · {activity.type}</span></Link>
        <time dateTime={activity.occurred_at} title={formatTime(activity.occurred_at)}>{formatShortTime(activity.occurred_at, today)}</time>
      </li>)}
    </ul> : <p className="empty">No recent activities.</p>}
  </section>
}

export default function Dashboard() {
  const resource = useResource<DashboardData>('/dashboard')
  const today = useToday()
  const lastDate = useRef(today)
  const { data, reload, replace } = resource
  useEffect(() => {
    if (lastDate.current !== today) {
      lastDate.current = today
      reload()
    }
  }, [today, reload])

  function completed(id: number) {
    if (!data) return
    replace({
      ...data,
      overdue: data.overdue.filter((activity) => activity.id !== id),
      upcoming: data.upcoming.filter((activity) => activity.id !== id),
    })
    reload()
  }

  return <>
    <PageHeader title="Dashboard"
      subtitle={<time className="dashboard-date muted" dateTime={today}>{formatLongDate(today)}</time>}
      action={<AddRecord kind="deals" onSaved={reload} showIcon />} />
    {data ? <div className="dashboard">
      <div className="dashboard-metrics">
        <section className="metric panel" aria-label="Open pipeline">
          <h2>Open pipeline</h2><MoneyAmount cents={data.totals.open_value_cents} />
        </section>
        <section className="metric panel expected-metric" aria-label="Expected revenue">
          <h2>Expected revenue</h2><MoneyAmount cents={data.totals.expected_cents} />
        </section>
      </div>
      <div className="dashboard-columns">
        <WonSales months={data.won_months} />
        <FollowUps activities={[...data.overdue, ...data.upcoming]} today={today} onDone={completed} />
        <Funnel totals={data.totals} />
        <RecentActivity activities={data.recent} today={today} />
        <PipelineOverview totals={data.totals} />
      </div>
    </div> : <LoadState error={resource.error} retry={reload} />}
  </>
}
