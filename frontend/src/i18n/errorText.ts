import { ApiError } from '../api/client'
import { en, type MessageKey } from './catalogs/en'
import type { Translate } from './useT'

const known = (key: string): key is MessageKey => key in en

/** The catalog key for an error's code, narrowed by the record or the kind of problem it names. */
function keyFor(error: ApiError): MessageKey | undefined {
  const narrow = error.values.record ?? error.values.kind
  return [`error.${error.code}.${narrow}`, `error.${error.code}`].find(known) as MessageKey | undefined
}

/** The message in the chosen language: from the error's code, else the backend's own English message. */
export function errorText(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) return t('error.generic')
  const key = keyFor(error)
  if (!key) return error.message
  const { field } = error.values
  if (field !== undefined && !known(`field.${field}`)) return error.message
  return t(key, { ...error.values, ...(field !== undefined && { field: t(`field.${field}` as MessageKey) }) })
}
