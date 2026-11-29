import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { ApiError, createClient, type Client } from './api/client'
import { createDemoClient } from './api/demo'
import { modeById } from './app/modes'
import { useRoute } from './app/router'
import { Shell } from './app/Shell'
import { useDensity } from './app/density'
import { effectiveStyle, useStylePref } from './app/stylePref'
import { Workspace } from './app/Workspace'
import { Login } from './features/auth/Login'
import { ModulesPage } from './features/modules/ModulesPage'
import { useI18n } from './i18n'

/** Built with `vite build --mode demo` for the public "Try it online" site. */
export const DEMO = import.meta.env.VITE_PELORUS_DEMO === '1'
const TOKEN_KEY = 'pelorus.devToken'

function readToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function App() {
  const qc = useQueryClient()
  const { lang } = useI18n()
  const route = useRoute()
  const [stylePref, setStylePref] = useStylePref()
  const [density, setDensity] = useDensity()
  const [token, setToken] = useState<string | null>(readToken)
  const client: Client = useMemo(() => (DEMO ? createDemoClient() : createClient(() => token)), [token])
  const signedIn = DEMO || token !== null
  const me = useQuery({ queryKey: ['me', token], queryFn: client.me, enabled: signedIn, retry: false })

  const workspace = route.kind === 'workspace' ? route.id : null
  const style = effectiveStyle(stylePref, workspace)

  useEffect(() => {
    document.documentElement.dataset.style = style
    document.documentElement.lang = lang
    document.title = workspace ? `${modeById(workspace).name[lang]} · PELORUS` : 'PELORUS'
  }, [style, lang, workspace])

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
  if (!signedIn || unauthorized) return <Login onSubmit={signIn} />

  const canWrite = me.data?.permissions.includes('case.create') ?? false
  const canClose = me.data?.permissions.includes('case.close') ?? false

  return (
    <Shell
      route={route}
      me={me.data}
      demo={DEMO}
      stylePref={stylePref}
      onStylePref={setStylePref}
      density={density}
      onDensity={setDensity}
      onSignOut={DEMO ? null : signOut}
    >
      {route.kind === 'modules' ? (
        <ModulesPage client={client} />
      ) : (
        <Workspace id={route.id} client={client} canWrite={canWrite} canClose={canClose} demo={DEMO} />
      )}
    </Shell>
  )
}
