import { toast } from 'sonner'
import type { Activity } from '../api/client'
import { useSaveActivity } from '../api/queries'

/** La case « faite » d'une relance. Elle ne se coche qu'une fois la modification enregistrée. */
export function FollowUpCheckbox({ activity }: { activity: Activity }) {
  const save = useSaveActivity()
  const toggle = () =>
    save.mutate(
      { id: activity.id, input: { done: !activity.done } },
      {
        onSuccess: ({ done }) => toast(done ? 'Relance marquée comme faite.' : 'Relance de nouveau à faire.'),
        onError: (error) => toast.error(`La relance n'a pas été modifiée. ${error.message}`),
      },
    )
  return (
    <input
      type="checkbox"
      className="checkbox"
      checked={activity.done}
      disabled={save.isPending}
      aria-label={`Relance faite : ${activity.description}`}
      onChange={toggle}
    />
  )
}
