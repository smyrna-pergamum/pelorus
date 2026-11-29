import { useMemo, useState, type FormEvent } from 'react'
import { EVENTS, type LogEvent } from '../../demo/data'
import { useI18n } from '../../i18n'
import { DemoBadge } from '../../ui/primitives'
import { matches, parseQuery, toCsv, toXml } from './query'

type Fmt = 'json' | 'xml' | 'csv'

const SAVED = [
  'level:critical',
  'host:WIN-DC-01 powershell',
  'id:4688 id:4104',
  'provider:sysmon id:3',
  'lsass',
]

export function TerminalAnalyst() {
  const { l } = useI18n()
  const [input, setInput] = useState('host:WIN-DC-01 level:critical level:high')
  const [query, setQuery] = useState(input)
  const [history, setHistory] = useState<readonly string[]>([input])
  const [fmt, setFmt] = useState<Fmt>('json')
  const parsed = useMemo(() => parseQuery(query), [query])
  const rows = useMemo(() => EVENTS.filter((e) => matches(e, parsed)), [parsed])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected: LogEvent | undefined = rows.find((e) => e.id === selectedId) ?? rows[0]

  function run(e?: FormEvent, q = input) {
    e?.preventDefault()
    setQuery(q)
    setInput(q)
    setHistory((h) => [q, ...h.filter((x) => x !== q)].slice(0, 8))
  }

  const rendered =
    !selected ? '' : fmt === 'json' ? JSON.stringify(selected, null, 2) : fmt === 'xml' ? toXml(selected) : toCsv(rows)

  return (
    <div className="term">
      <form className="term-prompt" onSubmit={run}>
        <span className="ps1">pelorus@PEL-2026-0142:~$</span>
        <label className="sr-only" htmlFor="q">
          {l('Query', 'Sorgu')}
        </label>
        <input id="q" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} autoComplete="off" />
        <button type="submit">{l('run', 'çalıştır')}</button>
      </form>
      <div className="term-status">
        <span>
          {rows.length}/{EVENTS.length} {l('events', 'olay')}
        </span>
        {parsed.errors.map((er) => (
          <span key={er} className="t-critical">
            error: {er}
          </span>
        ))}
        <span className="muted">{l('fields', 'alanlar')}: level host provider channel user id</span>
        <span className="spacer" />
        <DemoBadge label="demo" />
      </div>

      <div className="term-body">
        <aside className="term-side">
          <div className="term-h">{l('# saved queries', '# kayıtlı sorgular')}</div>
          {SAVED.map((s) => (
            <button key={s} className="term-link" onClick={() => run(undefined, s)}>
              {s}
            </button>
          ))}
          <div className="term-h">{l('# history', '# geçmiş')}</div>
          {history.map((s) => (
            <button key={s} className="term-link muted" onClick={() => run(undefined, s)}>
              {s}
            </button>
          ))}
        </aside>

        <div className="term-log" role="table" aria-label={l('Events', 'Olaylar')}>
          <div className="log-row head" role="row">
            <span>TIME</span>
            <span>ID</span>
            <span>LVL</span>
            <span>HOST</span>
            <span>MESSAGE</span>
          </div>
          {rows.map((e) => (
            <button key={e.id} role="row" className={`log-row lvl-${e.level} ${selected?.id === e.id ? 'on' : ''}`} onClick={() => setSelectedId(e.id)}>
              <span>{e.ts.slice(11, 19)}</span>
              <span>{e.eventId}</span>
              <span>{e.level.slice(0, 4).toUpperCase()}</span>
              <span>{e.host}</span>
              <span className="ellipsis">{e.message}</span>
            </button>
          ))}
          {rows.length === 0 && <div className="muted pad">{l('-- no events match --', '-- eşleşen olay yok --')}</div>}
        </div>

        <section className="term-detail">
          <div className="fmt-tabs" role="tablist">
            {(['json', 'xml', 'csv'] as const).map((f) => (
              <button key={f} role="tab" aria-selected={fmt === f} className={fmt === f ? 'on' : ''} onClick={() => setFmt(f)}>
                {f.toUpperCase()}
              </button>
            ))}
            <span className="muted small">{fmt === 'csv' ? l('all matching rows', 'eşleşen tüm satırlar') : selected?.id}</span>
          </div>
          <pre className="term-pre">{rendered}</pre>
        </section>
      </div>
      <div className="term-keys">
        <span>
          <kbd>Enter</kbd> {l('run', 'çalıştır')}
        </span>
        <span>
          <kbd>level:</kbd>critical|high|medium|low|info
        </span>
        <span>{l('read-only — no command reaches an endpoint', 'salt okunur — hiçbir komut uç noktaya gitmez')}</span>
      </div>
    </div>
  )
}
