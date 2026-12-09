import { useState } from 'react'
import { api } from '../api/client'
import { useChange } from '../api/hooks'
import type { ContactImpact, DealImpact, OrganizationImpact } from '../api/types'
import { contactEffect, dealEffect, organizationEffect } from '../lib/impact'
import { ConfirmDialog } from './ConfirmDialog'

type Kind = 'organizations' | 'contacts' | 'deals'
const WHAT: Record<Kind, string> = { organizations: 'organization', contacts: 'contact', deals: 'deal' }
const EFFECT = {
  organizations: (i: unknown) => organizationEffect(i as OrganizationImpact),
  contacts: (i: unknown) => contactEffect(i as ContactImpact),
  deals: (i: unknown) => dealEffect(i as DealImpact),
}

/**
 * Delete with a confirmation that names the record and says what happens to linked records,
 * fetched from the backend's delete-impact (R14, R43). Nothing is deleted until confirmed.
 */
export function useDelete(kind: Kind, onDeleted?: () => void) {
  const [target, setTarget] = useState<{ id: number; name: string; effect: string } | null>(null)
  const remove = useChange((id: number) => api.del(`/${kind}/${id}`), {
    what: WHAT[kind],
    success: `${WHAT[kind][0].toUpperCase()}${WHAT[kind].slice(1)} deleted`,
  })

  const ask = async (record: { id: number; name: string }) => {
    try {
      const impact = await api.get(`/${kind}/${record.id}/delete-impact`)
      setTarget({ ...record, effect: EFFECT[kind](impact) })
    } catch {
      setTarget({ ...record, effect: 'This cannot be undone.' })
    }
  }

  const dialog = (
    <ConfirmDialog
      open={!!target}
      onOpenChange={(o) => !o && setTarget(null)}
      name={target?.name ?? ''}
      effect={target?.effect}
      busy={remove.isPending}
      onConfirm={() =>
        target &&
        remove.mutate(target.id, {
          onSuccess: () => {
            setTarget(null)
            onDeleted?.()
          },
        })
      }
    />
  )
  return { ask, dialog }
}
