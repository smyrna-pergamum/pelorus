import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { Client } from '../../api/client'
import { NEXT_STATUS, type Case, type CaseStatus } from '../../api/types'
import { ErrorBanner } from '../../ErrorBanner'
import { useI18n } from '../../i18n'
import { Icon } from '../../ui/Icon'
import { Card, Pill } from '../../ui/primitives'
import { CaseDetail } from './CaseDetail'
import { CreateCaseForm } from './CreateCaseForm'
import { formatHours, sla } from './sla'

interface Props {
  readonly client: Client
  readonly canCreate: boolean
  readonly canClose: boolean
  readonly demo: boolean
}

export function CasesPage({ client, canCreate, canClose, demo }: Props) {
  const { l, lang } = useI18n()
  const qc = useQueryClient()
  const [selected, setSelected] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState<'all' | 'active' | 'closed'>('active')
  const cases = useQuery({ queryKey: ['cases'], queryFn: () => client.listCases(200) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['cases'] })
  const create = useMutation({
    mutationFn: client.createCase,
    onSuccess: (c) => {
      setSelected(c.id)
      setShowForm(false)
      return refresh()
    },
  })
  const move = useMutation({
    mutationFn: ({ c, to }: { c: Case; to: CaseStatus }) => client.transitionCase(c.id, to),
    onSuccess: refresh,
  })

  const now = Date.now()
  const all = cases.data?.data ?? []
  const rows = all.filter((c) => (filter === 'all' ? true : filter === 'closed' ? c.status === 'closed' : c.status !== 'closed'))
  const current = all.find((c) => c.id === selected) ?? rows[0] ?? null
  const fmt = new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const breached = all.filter((c) => sla(c, now)?.breached).length

  return (
    <div className="cases-layout">
      <div className="kpi-strip">
        <div>
          <span className="muted">{l('Active', 'Aktif')}</span>
          <b>{all.filter((c) => c.status !== 'closed').length}</b>
        </div>
        <div>
          <span className="muted">{l('Critical', 'Kritik')}</span>
          <b className="t-critical">{all.filter((c) => c.severity === 'critical' && c.status !== 'closed').length}</b>
        </div>
        <div>
          <span className="muted">{l('SLA breached', 'SLA aşıldı')}</span>
          <b className={breached ? 't-high' : ''}>{breached}</b>
        </div>
        <div>
          <span className="muted">{l('Closed', 'Kapalı')}</span>
          <b>{all.filter((c) => c.status === 'closed').length}</b>
        </div>
        <div className="spacer" />
        {canCreate && (
          <button onClick={() => setShowForm((v) => !v)}>
            <Icon name="plus" size={16} /> {l('New case', 'Yeni vaka')}
          </button>
        )}
      </div>

      {showForm && canCreate && <CreateCaseForm busy={create.isPending} onCreate={(i) => create.mutate(i)} />}

      <Card
        className="case-register"
        title={l('Case register', 'Vaka kaydı')}
        meta={demo ? l('Demo data · resets on reload', 'Demo veri · yenilemede sıfırlanır') : l('Live from the API', 'API\'den canlı')}
        actions={
          <div className="seg">
            {(['active', 'all', 'closed'] as const).map((f) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                {f === 'active' ? l('Active', 'Aktif') : f === 'all' ? l('All', 'Tümü') : l('Closed', 'Kapalı')}
              </button>
            ))}
          </div>
        }
      >
        <ErrorBanner error={cases.error ?? create.error ?? move.error} />
        {cases.isPending && <p className="muted">{l('Loading…', 'Yükleniyor…')}</p>}
        {rows.length === 0 && !cases.isPending && <p className="muted">{l('No cases in this view.', 'Bu görünümde vaka yok.')}</p>}
        {rows.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{l('Case', 'Vaka')}</th>
                  <th>{l('Severity', 'Önem')}</th>
                  <th>{l('Phase', 'Aşama')}</th>
                  <th>SLA</th>
                  <th>{l('Opened', 'Açılış')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const s = sla(c, now)
                  return (
                    <tr key={c.id} className={current?.id === c.id ? 'selected' : ''} onClick={() => setSelected(c.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSelected(c.id)}>
                      <td>
                        <strong>{c.title}</strong>
                        <div className="mono muted small">{c.id.slice(-8)}</div>
                      </td>
                      <td>
                        <Pill>{c.severity}</Pill>
                      </td>
                      <td>
                        <Pill tone="neutral">{c.status}</Pill>
                      </td>
                      <td className={s?.breached ? 't-critical nowrap' : 'nowrap'}>
                        {s ? (s.breached ? `${l('over', 'aşıldı')} ${formatHours(s.remainingHours)}` : formatHours(s.remainingHours)) : '—'}
                      </td>
                      <td className="nowrap muted">{fmt.format(new Date(c.created_at))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {current && (
        <CaseDetail
          c={current}
          demo={demo}
          busy={move.isPending}
          canAdvance={canCreate && NEXT_STATUS[current.status] !== null && NEXT_STATUS[current.status] !== 'closed'}
          canClose={canClose}
          onMove={(to) => move.mutate({ c: current, to })}
        />
      )}
    </div>
  )
}
