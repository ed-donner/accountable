import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type Deal, type DealPage, api } from '../api/client'
import { dealsQuery, reload } from '../api/queries'
import { useReopenedMessage } from '../deals/DealFormProvider'
import { type Move, applyMove } from './board'

/**
 * Les affaires du pipeline, avec les déplacements visibles dès le dépôt.
 *
 * Les données du serveur restent intactes : les déplacements en attente sont appliqués par-dessus.
 * Un échec retire simplement le sien, et la carte revient à sa place. Les enregistrements partent
 * l'un après l'autre, et aucun rechargement n'a lieu avant la dernière réponse.
 */
export function useMoveDeal() {
  const client = useQueryClient()
  const showReopened = useReopenedMessage()
  const [pending, setPending] = useState<Move[]>([])
  const queue = useRef({ last: Promise.resolve(), size: 0 })
  const query = useQuery({ ...dealsQuery, enabled: pending.length === 0 })

  const deals = useMemo(
    () => query.data && pending.reduce((current, move) => applyMove(current, move), query.data),
    [query.data, pending],
  )

  const move = useCallback(
    (change: Move) => {
      const send = async () => {
        const before = client.getQueryData(dealsQuery.queryKey)?.find(({ id }) => id === change.id)
        try {
          const { id, stage, position } = change
          const saved = await api<DealPage>('POST', `/deals/${id}/move`, { stage, position })
          client.setQueryData(dealsQuery.queryKey, (current?: Deal[]) => current && applyMove(current, change))
          showReopened(saved, before)
        } catch (error) {
          toast.error(`Le déplacement n'a pas été enregistré. ${(error as Error).message}`)
        }
        setPending((moves) => moves.filter((other) => other !== change))
        queue.current.size -= 1
        if (queue.current.size === 0) void reload(client)
      }
      // Un rechargement déjà parti pourrait ramener l'ancien état : il est abandonné.
      void client.cancelQueries({ queryKey: dealsQuery.queryKey, exact: true })
      setPending((moves) => [...moves, change])
      queue.current.size += 1
      queue.current.last = queue.current.last.then(send)
    },
    [client, showReopened],
  )

  return { query, deals, move }
}
