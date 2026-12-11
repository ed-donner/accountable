import { useContact, useDeal, useDeleteContact, useDeleteDeal, useDeleteOrganization } from '../api/queries'
import type { Organization } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { contactMessage, dealMessage, organizationMessage } from './deleteMessages'

type Props = { onClose: () => void; onDeleted?: () => void }

export function DeleteOrganization({ organization, onClose, onDeleted }: Props & { organization: Organization }) {
  const remove = useDeleteOrganization()
  const { message, refused } = organizationMessage(
    organization.name,
    organization.deal_count,
    organization.contact_count,
  )
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={refused ? 'Can’t delete organization' : 'Delete organization'}
      message={message}
      refused={refused}
      successMessage="Organization deleted"
      onConfirm={async () => {
        await remove.mutateAsync(organization.id)
        onDeleted?.()
      }}
    />
  )
}

export function DeleteContact({ id, onClose, onDeleted }: Props & { id: number }) {
  const remove = useDeleteContact()
  const { data } = useContact(id)
  if (!data) return null
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title="Delete contact"
      message={contactMessage(data.name, data.activity_count, data.deal_count).message}
      successMessage="Contact deleted"
      onConfirm={async () => {
        await remove.mutateAsync(id)
        onDeleted?.()
      }}
    />
  )
}

export function DeleteDeal({ id, onClose, onDeleted }: Props & { id: number }) {
  const remove = useDeleteDeal()
  const { data } = useDeal(id)
  if (!data) return null
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title="Delete deal"
      message={dealMessage(data.name, data.activity_count).message}
      successMessage="Deal deleted"
      onConfirm={async () => {
        await remove.mutateAsync(id)
        onDeleted?.()
      }}
    />
  )
}
