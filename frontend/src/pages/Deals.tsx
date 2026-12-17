import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDeals } from '../api/queries'
import type { Deal } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { StageChip } from '../components/StageChip'
import { DealForm } from '../forms/DealForm'
import { DeleteDeal } from '../forms/DeleteDialogs'
import { useFormat } from '../i18n/useFormat'
import { useT, type Translate } from '../i18n/useT'
import type { Format } from '../lib/format'
import { STAGES } from '../lib/stages'

const NONE: Deal[] = []

export function CloseDate({ deal }: { deal: Deal }) {
  const { t } = useT()
  const { formatDate } = useFormat()
  return (
    <span className="cell-late">
      {deal.late && <span className="late-chip">{t('common.late')}</span>}
      <span style={deal.late ? { color: 'var(--raspberry-text)', fontWeight: 600 } : undefined}>
        {formatDate(deal.close_date)}
      </span>
    </span>
  )
}

const makeColumns = (t: Translate, { money, percent }: Format): Column<Deal>[] => [
  {
    id: 'name',
    header: t('field.name'),
    value: (d) => d.name,
    cell: (d) => (
      <Link className="cell-name" to={`/deals/${d.id}`}>
        {d.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: t('field.organization_id'),
    value: (d) => d.organization_name,
    cell: (d) => <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>,
  },
  {
    id: 'contact',
    header: t('form.mainContact'),
    value: (d) => d.contact_name ?? '',
    cell: (d) => d.contact_id && <Link to={`/contacts/${d.contact_id}`}>{d.contact_name}</Link>,
  },
  {
    id: 'stage',
    header: t('field.stage'),
    value: (d) => t(`stage.${d.stage}`),
    sortValue: (d) => STAGES.indexOf(d.stage),
    cell: (d) => <StageChip stage={d.stage} />,
  },
  { id: 'value', header: t('field.value'), value: (d) => d.value, cell: (d) => money(d.value), kind: 'number' },
  {
    id: 'probability',
    header: t('field.probability'),
    value: (d) => d.probability,
    cell: (d) => percent(d.probability / 100),
    kind: 'number',
  },
  {
    id: 'expected',
    header: t('column.expectedRevenue'),
    value: (d) => d.expected_revenue,
    cell: (d) => money(d.expected_revenue),
    kind: 'number',
  },
  {
    id: 'close_date',
    header: t('field.close_date'),
    value: (d) => d.close_date,
    cell: (d) => <CloseDate deal={d} />,
    kind: 'date',
  },
]

export default function Deals() {
  const { t } = useT()
  const format = useFormat()
  const columns = useMemo(() => makeColumns(t, format), [t, format])
  const { data = NONE, isPending } = useDeals()
  const navigate = useNavigate()
  const [form, setForm] = useState<{ deal?: Deal } | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)

  return (
    <>
      <PageHeader title={t('page.deals')} subtitle={isPending ? undefined : t('count.deals', { count: data.length })}>
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> {t('deal.new')}
        </button>
      </PageHeader>
      {!isPending && (
        <DataTable
          data={data}
          columns={columns}
          noun="deal"
          defaultSort={{ id: 'close_date' }}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={(deal) => setForm({ deal })}
          onDelete={setDeleting}
        />
      )}
      {form && <DealForm open onOpenChange={() => setForm(null)} deal={form.deal} />}
      {deleting && <DeleteDeal id={deleting.id} onClose={() => setDeleting(null)} />}
    </>
  )
}
