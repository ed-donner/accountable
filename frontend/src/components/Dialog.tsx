import { cloneElement, useEffect, useId, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from 'react'
import { ApiError } from '../api'

export function Dialog({ title, onClose, busy = false, children }: {
  title: string; onClose: () => void; busy?: boolean; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => {
    event.preventDefault()
    if (!busy) onClose()
  }}>
    <h2 id={titleId}>{title}</h2>
    {children}
  </dialog>
}

export function useFormSave(onSaved: () => void) {
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError>()
  async function submit(event: FormEvent, save: () => Promise<unknown>) {
    event.preventDefault()
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(undefined)
    try {
      await save()
      onSaved()
    } catch (failure) {
      setError(failure instanceof ApiError ? failure : new ApiError((failure as Error).message))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  return { busy, error, submit }
}

export function Field({ label, error, children }: {
  label: string; error?: string; children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>
}) {
  const id = useId()
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': error ? id + '-error' : undefined })}
    {error && <span className="field-error" id={id + '-error'}>{error}</span>}
  </div>
}

export function SaveActions({ onClose, busy, label = 'Save', danger = false }: {
  onClose: () => void; busy: boolean; label?: string; danger?: boolean
}) {
  return <div className="dialog-actions">
    <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
    <button className={danger ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Saving…' : label}</button>
  </div>
}

export function ConfirmDialog({ title, message, allowed = true, destroy, onClose, onSaved }: {
  title: string; message: string; allowed?: boolean; destroy: () => Promise<unknown>
  onClose: () => void; onSaved: () => void
}) {
  const { busy, error, submit } = useFormSave(onSaved)
  return <Dialog title={title} onClose={onClose} busy={busy}>
    <p>{message}</p>
    {allowed ? <form onSubmit={(event) => void submit(event, destroy)}>
      {error && <p className="error" role="alert">{error.message}</p>}
      <SaveActions onClose={onClose} busy={busy} label="Delete" danger />
    </form> : <div className="dialog-actions"><button onClick={onClose}>Close</button></div>}
  </Dialog>
}
