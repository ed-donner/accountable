import { useState } from 'react'
import { Details, PageHeader } from '../../components/layout'
import { RecordDetail } from '../../components/RecordDetail'
import { nameColumn, RecordTable } from '../../components/RecordTable'
import { contactSpec } from '../contacts/screens'
import { useDealSpec } from '../deals/screens'
import { NextFollowUp } from '../activities/Timeline'
import type { Organization } from './api'

const spec = {
  kind: 'organizations' as const,
  columns: [
    nameColumn<Organization>('organizations'),
    { id: 'website', label: 'Website', value: (row: Organization) => row.website ?? '' },
    { id: 'industry', label: 'Industry', value: (row: Organization) => row.industry ?? '' },
  ],
}

export function Organizations() {
  return <><PageHeader title="Organizations" /><RecordTable spec={spec} /></>
}

export function OrganizationDetail() {
  const dealSpec = useDealSpec()
  const [version, setVersion] = useState(0)
  const refreshFollowUp = () => setVersion((current) => current + 1)
  return <RecordDetail<Organization> kind="organizations" label="Organizations">
    {(organization) => <div className="detail-stack">
      <section className="panel">
        <h2>Organization details</h2>
        <Details fields={[
          ['Website', organization.website && <a href={organization.website}>{organization.website}</a>],
          ['Industry', organization.industry],
          ['Notes', organization.notes],
        ]} />
      </section>
      <NextFollowUp organizationId={organization.id} version={version} />
      <RecordTable key={`contacts-${organization.id}`} spec={contactSpec} heading="Contacts" organizationId={organization.id} onChange={refreshFollowUp} />
      <RecordTable key={`deals-${organization.id}`} spec={dealSpec} heading="Deals" organizationId={organization.id} onChange={refreshFollowUp} />
    </div>}
  </RecordDetail>
}
