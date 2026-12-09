import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '../api/client'

/** Show the backend's 422 field errors next to their fields. Returns true if any were shown. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  if (!(err instanceof ApiError)) return false
  const fields = err.fieldErrors()
  for (const [field, message] of Object.entries(fields)) setError(field as Path<T>, { message })
  return Object.keys(fields).length > 0
}
