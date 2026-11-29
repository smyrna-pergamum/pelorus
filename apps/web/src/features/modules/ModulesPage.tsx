import { useQuery } from '@tanstack/react-query'
import type { Client } from '../../api/client'
import type { ModuleInfo } from '../../api/types'
import { ErrorBanner } from '../../ErrorBanner'
import { useI18n } from '../../i18n'

const GROUPS: readonly ModuleInfo['group'][] = ['core', 'dfir', 'intelligence', 'enterprise']

export function ModulesPage({ client }: { readonly client: Client }) {
  const { t } = useI18n()
  const q = useQuery({ queryKey: ['modules'], queryFn: client.modules })

  return (
    <section className="card">
      <header className="row">
        <h2>{t('modules')}</h2>
        {q.data && (
          <span className="muted">
            {t('edition')}: <strong>{q.data.license.edition}</strong> · {t('licenseState')}: {q.data.license.state}
          </span>
        )}
      </header>
      <ErrorBanner error={q.error} />
      {q.isPending && <p className="muted">{t('loading')}</p>}
      {q.data &&
        GROUPS.map((g) => (
          <div key={g} className="module-group">
            <h3>{g.toUpperCase()}</h3>
            <ul className="module-grid">
              {q.data.modules
                .filter((m) => m.group === g)
                .map((m) => (
                  <li key={m.id} className={m.active ? 'module on' : 'module off'} title={m.reason ?? ''}>
                    <span className="dot" aria-hidden />
                    <span>{m.name}</span>
                    <span className="muted small">{m.active ? t('active') : t('inactive')}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
    </section>
  )
}
