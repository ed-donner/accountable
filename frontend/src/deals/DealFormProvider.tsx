import { type ReactNode, createContext, useCallback, useContext, useState } from 'react'
import { toast } from 'sonner'
import type { Deal, DealPage } from '../api/client'
import { formatDate } from '../lib/format'
import { isOpen } from '../lib/stages'
import { DealForm, type DealDefaults } from './DealForm'

interface Request {
  deal?: Deal
  defaults?: DealDefaults
}
type OpenDealForm = (request: Request) => void

const DealFormContext = createContext<OpenDealForm>(() => {
  throw new Error('DealFormProvider est absent')
})

/** Ouvre le formulaire d'une affaire depuis n'importe quel écran ou message. */
export const useDealForm = () => useContext(DealFormContext)

/** Une affaire rouverte garde sa date de conclusion : proposer de la modifier (spec 1.5). */
export function useReopenedMessage() {
  const openDealForm = useDealForm()
  return useCallback(
    (saved: DealPage, before?: Deal) => {
      if (!before || isOpen(before.stage) || !isOpen(saved.stage) || !saved.close_date) return
      toast(`Affaire rouverte. Sa date de conclusion reste le ${formatDate(saved.close_date)}.`, {
        duration: 10_000,
        action: { label: 'Modifier la date', onClick: () => openDealForm({ deal: saved }) },
      })
    },
    [openDealForm],
  )
}

export function DealFormProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request>()
  return (
    <DealFormContext value={setRequest}>
      {children}
      {request && <OpenForm request={request} onClose={() => setRequest(undefined)} />}
    </DealFormContext>
  )
}

function OpenForm({ request, onClose }: { request: Request; onClose: () => void }) {
  const onSaved = useReopenedMessage()
  return <DealForm {...request} onClose={onClose} onSaved={onSaved} />
}
