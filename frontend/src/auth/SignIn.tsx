import { useState, type FormEvent } from 'react'
import { useT } from '../i18n/useT'
import { useAuth } from './useAuth'
import './SignIn.css'

/** The screen every address shows until someone signs in. */
export function SignIn() {
  const { signIn, notice } = useAuth()
  const { t } = useT()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(await signIn(email, password))
    setBusy(false)
  }

  return (
    <main className="sign-in">
      <form className="panel sign-in-card" onSubmit={submit}>
        <span className="sign-in-logo" aria-hidden>
          A
        </span>
        <h1>{t('signIn.title')}</h1>
        {notice && <p className="sign-in-notice">{notice}</p>}
        <div className="field">
          <label htmlFor="sign-in-email">{t('signIn.email')}</label>
          <input
            id="sign-in-email"
            className="input"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="sign-in-password">{t('signIn.password')}</label>
          <input
            id="sign-in-password"
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn sign-in-button" disabled={busy}>
          {t('signIn.submit')}
        </button>
        {error && (
          <p role="alert" className="field-error sign-in-error">
            {error}
          </p>
        )}
      </form>
    </main>
  )
}
