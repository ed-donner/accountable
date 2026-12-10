import type { ReactNode } from 'react'

type Props = { label: string; htmlFor: string; required?: boolean; error?: string; children: ReactNode }

/** A labeled form field with its error underneath. */
export function Field({ label, htmlFor, required, error, children }: Props) {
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
          {error}
        </span>
      )}
    </div>
  )
}

export type Errors<K extends string> = Partial<Record<K, string>>

/** Props for an input showing an error. */
export const invalid = (id: string, error?: string) =>
  error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : {}
