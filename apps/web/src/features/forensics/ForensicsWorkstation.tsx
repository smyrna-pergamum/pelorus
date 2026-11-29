import { useMemo, useState } from 'react'
import { EVIDENCE, TIMELINE, type EvidenceItem } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Icon, type IconName } from '../../ui/Icon'
import { DemoBadge, Pill } from '../../ui/primitives'
import { hexDump, sampleBytes, stringsFor } from './viewers'

const KIND_ICON: Record<EvidenceItem['kind'], IconName> = {
  disk: 'database',
  memory: 'cpu',
  eventlog: 'report',
  pcap: 'globe',
  file: 'file',
  triage: 'activity',
}

type Tab = 'hex' | 'strings' | 'parsed'

export function ForensicsWorkstation() {
  const { l } = useI18n()
  const [selected, setSelected] = useState<EvidenceItem>(EVIDENCE[3] ?? (EVIDENCE[0] as EvidenceItem))
  const [tab, setTab] = useState<Tab>('hex')
  const groups = useMemo(() => {
    const kinds = [...new Set(EVIDENCE.map((e) => e.kind))]
    return kinds.map((k) => ({ kind: k, items: EVIDENCE.filter((e) => e.kind === k) }))
  }, [])
  const hex = useMemo(() => hexDump(sampleBytes(selected)), [selected])

  return (
    <div className="fw">
      <aside className="fw-tree panel" aria-label={l('Evidence explorer', 'Delil gezgini')}>
        <div className="panel-title">
          {l('Evidence explorer', 'Delil gezgini')} <DemoBadge label="demo" />
        </div>
        <div className="tree-root">
          <Icon name="folder" size={15} /> PEL-2026-0142
        </div>
        {groups.map((g) => (
          <div key={g.kind} className="tree-group">
            <div className="tree-kind">
              <Icon name={KIND_ICON[g.kind]} size={14} /> {g.kind}
            </div>
            {g.items.map((e) => (
              <button key={e.id} className={selected.id === e.id ? 'tree-item on' : 'tree-item'} onClick={() => setSelected(e)}>
                <span className="mono">{e.name}</span>
                <small className="muted">{e.size}</small>
              </button>
            ))}
          </div>
        ))}
      </aside>

      <section className="fw-center panel">
        <div className="fw-tabs" role="tablist">
          {(['hex', 'strings', 'parsed'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'hex' ? 'Hex' : t === 'strings' ? 'Strings' : l('Parsed', 'Ayrıştırılmış')}
            </button>
          ))}
          <span className="spacer" />
          <span className="muted small mono">{selected.id} · {l('read-only original', 'salt okunur orijinal')}</span>
        </div>
        {tab === 'hex' && (
          <pre className="hex" aria-label="hex view">
            {hex.join('\n')}
          </pre>
        )}
        {tab === 'strings' && (
          <ul className="strings">
            {stringsFor(selected).map((s) => (
              <li key={s} className={/http|lsass|enc|Alloc|WriteProcess|IEX/i.test(s) ? 'hit mono' : 'mono'}>
                {s}
              </li>
            ))}
          </ul>
        )}
        {tab === 'parsed' && (
          <table className="parsed">
            <tbody>
              <tr><th>{l('Format', 'Biçim')}</th><td>{selected.kind === 'file' ? 'PE32 executable (GUI) Intel 80386' : selected.kind}</td></tr>
              <tr><th>{l('Signature', 'İmza')}</th><td className={selected.kind === 'file' ? 't-critical' : ''}>{selected.kind === 'file' ? l('Unsigned', 'İmzasız') : '—'}</td></tr>
              <tr><th>{l('Entropy', 'Entropi')}</th><td>{selected.kind === 'file' ? '7.82 / 8.00 (packed?)' : '—'}</td></tr>
              <tr><th>YARA-X</th><td>{selected.kind === 'file' ? <Pill tone="critical">PELORUS_Suspicious_Service_Dropper</Pill> : l('no match', 'eşleşme yok')}</td></tr>
              <tr><th>{l('Parser', 'Ayrıştırıcı')}</th><td className="mono">analysis-worker 0.1.0 · {selected.kind === 'eventlog' ? 'evtx 0.8' : 'pe-parser 0.1'}</td></tr>
            </tbody>
          </table>
        )}
      </section>

      <aside className="fw-meta panel" aria-label={l('Metadata', 'Üst veri')}>
        <div className="panel-title">{l('Metadata & custody', 'Üst veri ve gözetim')}</div>
        <dl>
          <dt>SHA-256</dt>
          <dd className="mono break">{selected.sha256}</dd>
          <dt>{l('Host', 'Ana makine')}</dt>
          <dd>{selected.host}</dd>
          <dt>{l('Acquisition', 'Edinim')}</dt>
          <dd>{selected.method}</dd>
          <dt>{l('Manifest', 'Manifest')}</dt>
          <dd>{selected.verified ? <Pill tone="ok">Ed25519 ✓</Pill> : <Pill tone="high">{l('verification pending', 'doğrulama bekliyor')}</Pill>}</dd>
        </dl>
        <div className="panel-title sub">{l('Chain of custody', 'Gözetim zinciri')}</div>
        <ol className="custody">
          {selected.custody.map((c) => (
            <li key={`${c.at}-${c.action}`}>
              <b>{c.action}</b>
              <small className="muted">
                {c.at} · {c.actor}
              </small>
            </li>
          ))}
        </ol>
      </aside>

      <section className="fw-strip panel" aria-label={l('Timeline strip', 'Zaman şeridi')}>
        <div className="panel-title">{l('Timeline · WIN-DC-01 · 14:10–14:55 UTC', 'Zaman çizelgesi · WIN-DC-01 · 14:10–14:55 UTC')}</div>
        <div className="strip">
          {TIMELINE.map((e) => (
            <span key={e.id} className={`strip-mark sev-${e.sev}`} style={{ left: `${(e.t / 45) * 100}%` }} title={`14:${String(10 + Math.floor(e.t)).padStart(2, '0')} · ${e.title}`} />
          ))}
        </div>
      </section>
    </div>
  )
}
