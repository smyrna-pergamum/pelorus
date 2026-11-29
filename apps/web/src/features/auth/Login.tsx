import { useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n'
import { Emblem } from '../../ui/Emblem'

export function Login({ onSubmit }: { readonly onSubmit: (token: string) => void }) {
  const { t, lang, setLang } = useI18n()
  const [token, setToken] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const v = token.trim()
    if (v) onSubmit(v)
  }

  return (
    <main className="login">
      <form className="card login-card" onSubmit={submit}>
        <Emblem size={64} />
        <h1>PELORUS</h1>
        <p className="muted">{t('tagline')}</p>
        <label>
          {t('devToken')}
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} required />
        </label>
        <p className="hint">{t('devTokenHint')}</p>
        <button type="submit">{t('signIn')}</button>
        <button type="button" className="ghost" onClick={() => setLang(lang === 'en' ? 'tr' : 'en')}>
          {lang === 'en' ? 'Türkçe' : 'English'}
        </button>
      </form>
    </main>
  )
}
