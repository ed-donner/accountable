import { useT } from '../i18n/useT'

type Props = { addedBy: string; changedBy: string | null }

/** "Added by Dana Lee", with "· Last changed by Sam Roy" only when someone else changed it last. */
export function AddedBy({ addedBy, changedBy }: Props) {
  const { t } = useT()
  return (
    <span className="added-by">
      {changedBy === null ? t('addedBy.added', { name: addedBy }) : t('addedBy.changed', { name: addedBy, changedBy })}
    </span>
  )
}
