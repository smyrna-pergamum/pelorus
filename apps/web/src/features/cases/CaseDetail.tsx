import { NEXT_STATUS, type Case, type CaseStatus } from '../../api/types'
import { EVIDENCE, REPORTS } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Icon } from '../../ui/Icon'
import { Card, DemoBadge, Meter, Pill } from '../../ui/primitives'
import { PHASES, formatHours, phaseIndex, sla } from './sla'

interface Props {
  readonly c: Case
  readonly demo: boolean
  readonly busy: boolean
  readonly canAdvance: boolean
  readonly canClose: boolean
  readonly onMove: (to: CaseStatus) => void
}

export function CaseDetail({ c, demo, busy, canAdvance, canClose, onMove }: Props) {
  const { l } = useI18n()
  const s = sla(c, Date.now())
  const idx = phaseIndex(c.status)
  const next = NEXT_STATUS[c.status]
  const linked = c.severity === 'critical' ? EVIDENCE.slice(0, 4) : EVIDENCE.slice(4, 5)

  return (
    <Card className="case-detail" title={c.title} meta={<span className="mono">{c.id}</span>} actions={<Pill>{c.severity}</Pill>}>
      <ol className="stepper" aria-label={l('Lifecycle', 'Yaşam döngüsü')}>
        {PHASES.map((p, i) => (
          <li key={p} className={i < idx ? 'done' : i === idx ? 'now' : ''} title={p} aria-current={i === idx ? 'step' : undefined}>
            <span className="step-dot">{i < idx ? <Icon name="check" size={12} /> : i + 1}</span>
            <span className="step-label">{p}</span>
          </li>
        ))}
      </ol>

      <div className="detail-grid">
        <div>
          <span className="muted small">SLA</span>
          {s ? (
            <>
              <Meter value={s.pctUsed} tone={s.breached ? 'critical' : s.pctUsed > 70 ? 'high' : 'ok'} label="SLA" />
              <small className={s.breached ? 't-critical' : 'muted'}>
                {s.breached ? l(`breached by ${formatHours(s.remainingHours)}`, `${formatHours(s.remainingHours)} aşıldı`) : l(`${formatHours(s.remainingHours)} remaining`, `${formatHours(s.remainingHours)} kaldı`)}
              </small>
            </>
          ) : (
            <p className="muted">{l('Closed — no SLA', 'Kapalı — SLA yok')}</p>
          )}
        </div>
        <div>
          <span className="muted small">{l('Owner', 'Sorumlu')}</span>
          <p>
            <Icon name="user" size={14} /> {l('Incident Commander', 'Olay Komutanı')}
          </p>
        </div>
      </div>

      <div className="detail-actions">
        {canAdvance && next && (
          <button disabled={busy} onClick={() => onMove(next)}>
            {l('Advance to', 'Sonraki aşama:')} {next}
          </button>
        )}
        {canClose && c.status !== 'closed' && (
          <button className="ghost" disabled={busy} onClick={() => onMove('closed')}>
            {l('Close case', 'Vakayı kapat')}
          </button>
        )}
        {canClose && c.status === 'closed' && (
          <button className="ghost" disabled={busy} onClick={() => onMove('open')}>
            {l('Re-open', 'Yeniden aç')}
          </button>
        )}
      </div>

      <h3 className="sub">
        {l('Linked evidence', 'Bağlı deliller')} {!demo && <DemoBadge label="sample" />}
      </h3>
      <ul className="link-list">
        {linked.map((e) => (
          <li key={e.id}>
            <Icon name={e.kind === 'pcap' ? 'globe' : e.kind === 'memory' ? 'cpu' : 'file'} size={15} />
            <span className="mono">{e.id}</span> {e.name}
            <span className="spacer" />
            <Pill>{e.verified ? 'verified' : 'pending'}</Pill>
          </li>
        ))}
      </ul>
      <h3 className="sub">{l('Reports', 'Raporlar')}</h3>
      <ul className="link-list">
        {REPORTS.slice(0, c.severity === 'critical' ? 2 : 1).map((r) => (
          <li key={r.id}>
            <Icon name="report" size={15} />
            <span className="mono">{r.id}</span> {r.title}
            <span className="spacer" />
            <Pill>{r.status}</Pill>
          </li>
        ))}
      </ul>
    </Card>
  )
}
