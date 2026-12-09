import type { ReactNode } from 'react'

interface Props {
  id: string
  label: string
  required?: boolean
  error?: string
  hint?: ReactNode
  children: ReactNode
}

export function Field({ id, label, required, error, hint, children }: Props) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <span className="muted small">{hint}</span>}
      {error && (
        <span className="error" id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

export function FormFoot({ onCancel, busy, label = 'Save' }: { onCancel: () => void; busy?: boolean; label?: string }) {
  return (
    <div className="dialog-foot">
      <button type="button" className="btn ghost" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="btn" disabled={busy}>
        {label}
      </button>
    </div>
  )
}
