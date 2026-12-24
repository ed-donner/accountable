import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useResource } from '../api'
import { LoadState, PageHeader } from './layout'
import type { CRMRecord, RecordKind } from './RecordForm'
import { RecordActions } from './RecordTable'

export function RecordDetail<T extends CRMRecord>({ kind, label, children }: {
  kind: RecordKind; label: string; children: (record: T, revision: number) => ReactNode
}) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [revision, setRevision] = useState(0)
  const resource = useResource<T>(`/${kind}/${id}`)
  const record = resource.data
  return <>
    <PageHeader title={record?.name ?? label} back={{ to: '/' + kind, label }}
      action={record && <RecordActions kind={kind} row={record} onSaved={() => {
        resource.reload()
        setRevision((current) => current + 1)
      }}
        onDeleted={() => navigate('/' + kind)} detail />} />
    {record ? children(record, revision) : <LoadState error={resource.error} retry={resource.reload} />}
  </>
}
