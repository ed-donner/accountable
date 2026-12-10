import { useParams } from 'react-router'

export function useRecordId(): number {
  const { id } = useParams()
  return Number(id)
}
