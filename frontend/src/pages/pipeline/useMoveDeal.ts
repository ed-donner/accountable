import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '../../api/client'
import { keys, useMeta } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { applyMove } from '../../lib/board'
import { isoDate } from '../../lib/format'
import type { StageId } from '../../lib/stages'

export interface MoveVars {
  id: number
  stage: StageId
  index: number
}

/** R73: the board changes the moment a card drops; if the save fails it goes back, with a message. */
export function useMoveDeal() {
  const qc = useQueryClient()
  const meta = useMeta()
  const usual = Object.fromEntries((meta.data?.stages ?? []).map((s) => [s.id, s.probability]))
  return useMutation({
    mutationFn: ({ id, stage, index }: MoveVars) => api.post<Deal>(`/deals/${id}/move`, { stage, index }),
    onMutate: async ({ id, stage, index }) => {
      await qc.cancelQueries({ queryKey: keys.deals, exact: true })
      const before = qc.getQueryData<Deal[]>(keys.deals)
      if (before) qc.setQueryData(keys.deals, applyMove(before, id, stage, index, usual, isoDate()))
      return { before }
    },
    onError: (_err, _vars, context) => {
      if (context?.before) qc.setQueryData(keys.deals, context.before)
      toast.error("Couldn't move the deal. Check your connection to the app and try again.")
    },
    onSettled: () => qc.invalidateQueries(),
  })
}
