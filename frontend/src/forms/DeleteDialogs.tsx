import { useContact, useDeal, useDeleteContact, useDeleteDeal, useDeleteOrganization } from '../api/queries'
import type { Organization } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useT } from '../i18n/useT'
import { contactMessage, dealMessage, organizationMessage } from './deleteMessages'

type Props = { onClose: () => void; onDeleted?: () => void }

export function DeleteOrganization({ organization, onClose, onDeleted }: Props & { organization: Organization }) {
  const { t } = useT()
  const remove = useDeleteOrganization()
  const { message, refused } = organizationMessage(
    t,
    organization.name,
    organization.deal_count,
    organization.contact_count,
  )
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={refused ? t('delete.organization.refusedTitle') : t('delete.organization.title')}
      message={message}
      refused={refused}
      successMessage={t('organization.deleted')}
      onConfirm={async () => {
        await remove.mutateAsync(organization.id)
        onDeleted?.()
      }}
    />
  )
}

export function DeleteContact({ id, onClose, onDeleted }: Props & { id: number }) {
  const { t } = useT()
  const remove = useDeleteContact()
  const { data } = useContact(id)
  if (!data) return null
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={t('delete.contact.title')}
      message={contactMessage(t, data.name, data.activity_count, data.deal_count).message}
      successMessage={t('contact.deleted')}
      onConfirm={async () => {
        await remove.mutateAsync(id)
        onDeleted?.()
      }}
    />
  )
}

export function DeleteDeal({ id, onClose, onDeleted }: Props & { id: number }) {
  const { t } = useT()
  const remove = useDeleteDeal()
  const { data } = useDeal(id)
  if (!data) return null
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={t('delete.deal.title')}
      message={dealMessage(t, data.name, data.activity_count).message}
      successMessage={t('deal.deleted')}
      onConfirm={async () => {
        await remove.mutateAsync(id)
        onDeleted?.()
      }}
    />
  )
}
