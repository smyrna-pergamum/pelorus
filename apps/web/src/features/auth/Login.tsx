import { useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n'

export function Login({ onSubmit }: { readonly onSubmit: (token: string) => void }) {
  const { t } = useI18n()
  const [token, setToken] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const v = token.trim()
    if (v) onSubmit(v)
  }

  return (
    <main className="login">
      <form className="card login-card" onSubmit={submit}>
        <img src="/pelorus.svg" alt="" width={48} height={48} />
        <h1>PELORUS</h1>
        <p className="muted">{t('tagline')}</p>
        <label>
          {t('devToken')}
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} required />
        </label>
        <p className="hint">{t('devTokenHint')}</p>
        <button type="submit">{t('signIn')}</button>
      </form>
    </main>
  )
}
