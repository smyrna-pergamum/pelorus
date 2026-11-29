import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { ApiError, createClient } from './api/client'
import { CasesPage } from './features/cases/CasesPage'
import { Login } from './features/auth/Login'
import { ModulesPage } from './features/modules/ModulesPage'
import { useI18n } from './i18n'

type View = 'cases' | 'modules'
const TOKEN_KEY = 'pelorus.devToken'

function readToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function App() {
  const { t, lang, setLang } = useI18n()
  const qc = useQueryClient()
  const [token, setToken] = useState<string | null>(readToken)
  const [view, setView] = useState<View>('cases')
  const client = useMemo(() => createClient(() => token), [token])
  const me = useQuery({ queryKey: ['me', token], queryFn: client.me, enabled: token !== null, retry: false })

  function signIn(tok: string) {
    try {
      sessionStorage.setItem(TOKEN_KEY, tok)
    } catch {
      /* storage unavailable: token stays in memory */
    }
    setToken(tok)
  }

  function signOut() {
    try {
      sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
    qc.clear()
    setToken(null)
  }

  const unauthorized = me.error instanceof ApiError && me.error.status === 401
  if (token === null || unauthorized) return <Login onSubmit={signIn} />

  const canCreate = me.data?.permissions.includes('case.create') ?? false

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <img src="/pelorus.svg" alt="" width={28} height={28} />
          <strong>PELORUS</strong>
        </div>
        <nav>
          <button className={view === 'cases' ? 'tab on' : 'tab'} onClick={() => setView('cases')}>
            {t('cases')}
          </button>
          <button className={view === 'modules' ? 'tab on' : 'tab'} onClick={() => setView('modules')}>
            {t('modules')}
          </button>
        </nav>
        <div className="user">
          <button className="ghost" onClick={() => setLang(lang === 'en' ? 'tr' : 'en')} aria-label="Language">
            {lang === 'en' ? 'TR' : 'EN'}
          </button>
          {me.data && <span className="muted">{me.data.display_name}</span>}
          <button className="ghost" onClick={signOut}>
            {t('signOut')}
          </button>
        </div>
      </header>
      <main className="content">
        {view === 'cases' ? <CasesPage client={client} canCreate={canCreate} /> : <ModulesPage client={client} />}
      </main>
    </div>
  )
}
