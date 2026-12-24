import { Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { request, useResource } from '../api'
import { statuses, type ContactStatus } from '../features/contacts/api'
import type { Stage } from '../features/deals/api'
import { DataTable, type TableColumn } from './DataTable'
import { ConfirmDialog, Dialog } from './Dialog'
import { LoadState } from './layout'
import { RecordForm, singular, type CRMRecord, type RecordKind } from './RecordForm'

interface RecordSpec<T extends CRMRecord> {
  kind: RecordKind
  columns: TableColumn<T>[]
}

export function nameColumn<T extends CRMRecord>(kind: RecordKind): TableColumn<T> {
  return {
    id: 'name', label: 'Name', value: (row) => row.name,
    render: (row) => <Link className="record-link" to={`/${kind}/${row.id}`}>{row.name}</Link>,
  }
}

export function AddRecord({ kind, organizationId, contactId, defaultStage, onSaved, label, disabled, className = 'primary', showIcon = false }: {
  kind: RecordKind; organizationId?: number; contactId?: number; defaultStage?: Stage
  onSaved: () => void; label?: string; disabled?: boolean; className?: string; showIcon?: boolean
}) {
  const [open, setOpen] = useState(false)
  return <>
    <button className={className} disabled={disabled} onClick={() => setOpen(true)}>
      {showIcon && <Plus className="add-icon" size={14} aria-hidden="true" />}{label ?? 'Add ' + singular[kind]}
    </button>
    {open && <RecordForm kind={kind} organizationId={organizationId} contactId={contactId} defaultStage={defaultStage}
      onClose={() => setOpen(false)} onSaved={() => { setOpen(false); onSaved() }} />}
  </>
}

export function RecordActions({ kind, row, onSaved, onDeleted = onSaved, detail = false }: {
  kind: RecordKind; row: CRMRecord; detail?: boolean; onSaved: () => void; onDeleted?: () => void
}) {
  const [dialog, setDialog] = useState<'edit' | 'delete'>()
  return <div className="row-actions">
    <button className={detail ? 'primary' : 'quiet'} aria-label={`Edit ${row.name}`} onClick={() => setDialog('edit')}>Edit</button>
    <button className="quiet" aria-label={`Delete ${row.name}`} onClick={() => setDialog('delete')}>Delete</button>
    {dialog === 'edit' && <RecordForm kind={kind} record={row} onClose={() => setDialog(undefined)}
      onSaved={() => { setDialog(undefined); onSaved() }} />}
    {dialog === 'delete' && <DeleteRecord kind={kind} row={row} onClose={() => setDialog(undefined)}
      onSaved={() => { setDialog(undefined); onDeleted() }} />}
  </div>
}

function DeleteRecord({ kind, row, onClose, onSaved }: {
  kind: RecordKind; row: CRMRecord; onClose: () => void; onSaved: () => void
}) {
  const path = `/${kind}/${row.id}`
  const preview = useResource<{ allowed: boolean; message: string }>(path + '/deletion')
  const title = 'Delete ' + row.name + '?'
  if (!preview.data) return <Dialog title={title} onClose={onClose}>
    <LoadState error={preview.error} retry={preview.reload} />
    <div className="dialog-actions"><button onClick={onClose}>Cancel</button></div>
  </Dialog>
  return <ConfirmDialog title={title} {...preview.data} onClose={onClose} onSaved={onSaved}
    destroy={() => request(path, 'DELETE')} />
}

export function RecordTable<T extends CRMRecord>({ spec, organizationId, contactId, onChange, heading }: {
  spec: RecordSpec<T>; organizationId?: number; contactId?: number; onChange?: () => void; heading?: string
}) {
  const { kind, columns } = spec
  const scope = contactId ? '?main_contact_id=' + contactId : organizationId ? '?organization_id=' + organizationId : ''
  const resource = useResource<T[]>('/' + kind + scope)
  const [status, setStatus] = useState<ContactStatus | ''>('')
  const rows = resource.data?.filter((row) => !status || ('status' in row && row.status === status))
  const refresh = () => { resource.reload(); onChange?.() }
  let filter: ReactNode
  if (kind === 'contacts') filter = <select aria-label="Contact status" value={status} onChange={(e) => setStatus(e.target.value as ContactStatus | '')}>
    <option value="">All statuses</option>
    {statuses.map((option) => <option key={option}>{option}</option>)}
  </select>

  return <section className="panel record-table">
    {heading && <h2>{heading}</h2>}
    {rows ? <DataTable rows={rows} columns={columns} scope={kind} filter={filter} filtered={Boolean(status)}
      actions={(row) => <RecordActions kind={kind} row={row} onSaved={refresh} />}
      add={<AddRecord kind={kind} organizationId={organizationId} contactId={contactId} onSaved={refresh} />} />
      : <LoadState error={resource.error} retry={resource.reload} />}
  </section>
}
