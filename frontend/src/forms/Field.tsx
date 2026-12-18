import type { ReactNode } from 'react'
import type { MessageKey } from '../i18n/catalogs/en'
import { useT } from '../i18n/useT'

type Props = { label: string; htmlFor: string; required?: boolean; error?: MessageKey; children: ReactNode }

/** A labeled form field with its error underneath. */
export function Field({ label, htmlFor, required, error, children }: Props) {
  const { t } = useT()
  return (
    <div className="field">
      <label htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="req" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <span className="field-error" id={`${htmlFor}-error`}>
          {t(error)}
        </span>
      )}
    </div>
  )
}

/** The message to show under each field, as catalog keys, so they follow a change of language. */
export type Errors<K extends string> = Partial<Record<K, MessageKey>>

/** Props for an input showing an error. */
export const invalid = (id: string, error?: MessageKey) =>
  error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : {}
