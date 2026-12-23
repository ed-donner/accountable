import { Pencil, Trash2 } from 'lucide-react'

/** Les deux boutons en haut de la page d'un enregistrement. */
export const RecordActions = ({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) => (
  <>
    <button className="button" type="button" onClick={onEdit}>
      <Pencil size={15} aria-hidden />
      Modifier
    </button>
    <button className="button" type="button" onClick={onDelete}>
      <Trash2 size={15} aria-hidden />
      Supprimer
    </button>
  </>
)
