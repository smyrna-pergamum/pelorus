import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Client } from '../../api/client'
import { NEXT_STATUS, type Case } from '../../api/types'
import { useI18n } from '../../i18n'
import { ErrorBanner } from '../../ErrorBanner'
import { CreateCaseForm } from './CreateCaseForm'

export function CasesPage({ client, canCreate }: { readonly client: Client; readonly canCreate: boolean }) {
  const { t, lang } = useI18n()
  const qc = useQueryClient()
  const cases = useQuery({ queryKey: ['cases'], queryFn: () => client.listCases() })
  const create = useMutation({
    mutationFn: client.createCase,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cases'] }),
  })
  const advance = useMutation({
    mutationFn: (c: Case) => {
      const next = NEXT_STATUS[c.status]
      if (!next) return Promise.reject(new Error('closed'))
      return client.transitionCase(c.id, next)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cases'] }),
  })
  const fmt = new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <section className="cases">
      {canCreate && <CreateCaseForm busy={create.isPending} onCreate={(i) => create.mutate(i)} />}
      <div className="card">
        <header className="row">
          <h2>{t('cases')}</h2>
          {cases.data && (
            <span className="muted">
              {cases.data.meta.total} {t('total')}
            </span>
          )}
        </header>
        <ErrorBanner error={cases.error ?? create.error ?? advance.error} />
        {cases.isPending && <p className="muted">{t('loading')}</p>}
        {cases.data && cases.data.data.length === 0 && <p className="muted">{t('noCases')}</p>}
        {cases.data && cases.data.data.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('title')}</th>
                  <th>{t('severity')}</th>
                  <th>{t('status')}</th>
                  <th>{t('created')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cases.data.data.map((c) => {
                  const next = NEXT_STATUS[c.status]
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.title}</strong>
                        {c.description && <div className="muted small">{c.description}</div>}
                      </td>
                      <td>
                        <span className={`badge sev-${c.severity}`}>{c.severity}</span>
                      </td>
                      <td>
                        <span className="badge">{c.status}</span>
                      </td>
                      <td className="nowrap">{fmt.format(new Date(c.created_at))}</td>
                      <td>
                        {canCreate && next && next !== 'closed' && (
                          <button className="ghost" disabled={advance.isPending} onClick={() => advance.mutate(c)}>
                            {t('advance')} {next}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
