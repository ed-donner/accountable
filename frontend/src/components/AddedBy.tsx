type Props = { addedBy: string; changedBy: string | null }

/** "Added by Dana Lee", with "· Last changed by Sam Roy" only when someone else changed it last. */
export function AddedBy({ addedBy, changedBy }: Props) {
  return (
    <span className="added-by">
      Added by {addedBy}
      {changedBy !== null && ` · Last changed by ${changedBy}`}
    </span>
  )
}
