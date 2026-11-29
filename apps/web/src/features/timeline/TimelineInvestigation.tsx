import { useEffect, useState } from 'react'
import { TIMELINE, type Lane, type TimelineEvent } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Icon, type IconName } from '../../ui/Icon'
import { DemoBadge, Pill } from '../../ui/primitives'

const LANES: readonly { lane: Lane; icon: IconName; en: string; tr: string }[] = [
  { lane: 'process', icon: 'cpu', en: 'Process', tr: 'Süreç' },
  { lane: 'user', icon: 'user', en: 'User', tr: 'Kullanıcı' },
  { lane: 'network', icon: 'globe', en: 'Network', tr: 'Ağ' },
  { lane: 'file', icon: 'file', en: 'File', tr: 'Dosya' },
  { lane: 'registry', icon: 'key', en: 'System / Registry', tr: 'Sistem / Kayıt' },
]
const SPAN = 45 // minutes, 14:10 → 14:55 UTC

export const clock = (t: number) => {
  const m = 10 + Math.floor(t)
  const s = Math.round((t % 1) * 60)
  return `14:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function TimelineInvestigation() {
  const { l, lang } = useI18n()
  const [lanes, setLanes] = useState<Set<Lane>>(() => new Set(LANES.map((x) => x.lane)))
  const [from, setFrom] = useState(0)
  const [to, setTo] = useState(SPAN)
  const [sel, setSel] = useState<TimelineEvent | undefined>(TIMELINE.find((e) => e.id === 't05'))
  const [cursor, setCursor] = useState<number | null>(null)

  useEffect(() => {
    if (cursor === null) return
    if (cursor >= to) {
      setCursor(null)
      return
    }
    const t = window.setTimeout(() => setCursor((c) => (c === null ? null : c + 0.5)), 120)
    return () => window.clearTimeout(t)
  }, [cursor, to])

  const width = Math.max(1, to - from)
  const x = (t: number) => ((t - from) / width) * 100
  const visible = TIMELINE.filter((e) => lanes.has(e.lane) && e.t >= from && e.t <= to)
  const ticks = Array.from({ length: 6 }, (_, i) => from + (width / 5) * i)

  function toggle(lane: Lane) {
    setLanes((prev) => {
      const n = new Set(prev)
      if (n.has(lane)) n.delete(lane)
      else n.add(lane)
      return n
    })
  }

  return (
    <div className="tl">
      <div className="tl-controls panel">
        <div className="lane-filters">
          {LANES.map((x) => (
            <label key={x.lane} className={`chip lane-${x.lane} ${lanes.has(x.lane) ? 'on' : ''}`}>
              <input type="checkbox" checked={lanes.has(x.lane)} onChange={() => toggle(x.lane)} />
              <Icon name={x.icon} size={14} /> {lang === 'tr' ? x.tr : x.en}
            </label>
          ))}
        </div>
        <div className="range">
          <label>
            {l('From', 'Başlangıç')} <b className="mono">{clock(from)}</b>
            <input type="range" min={0} max={SPAN - 1} step={0.5} value={from} onChange={(e) => setFrom(Math.min(Number(e.target.value), to - 1))} />
          </label>
          <label>
            {l('To', 'Bitiş')} <b className="mono">{clock(to)}</b>
            <input type="range" min={1} max={SPAN} step={0.5} value={to} onChange={(e) => setTo(Math.max(Number(e.target.value), from + 1))} />
          </label>
          <button className="ghost" onClick={() => (cursor === null ? setCursor(from) : setCursor(null))}>
            <Icon name={cursor === null ? 'play' : 'pause'} size={14} /> {cursor === null ? l('Replay', 'Oynat') : l('Pause', 'Duraklat')}
          </button>
          <button className="ghost" onClick={() => { setFrom(18); setTo(28) }}>
            {l('Zoom to attack window', 'Saldırı penceresine yakınlaş')}
          </button>
          <button className="ghost" onClick={() => { setFrom(0); setTo(SPAN) }}>
            {l('Reset', 'Sıfırla')}
          </button>
          <DemoBadge label="demo" />
        </div>
      </div>

      <div className="tl-main">
        <section className="tl-chart panel">
          <div className="tl-axis">
            <span />
            <div className="ticks">
              {ticks.map((t) => (
                <span key={t} style={{ left: `${x(t)}%` }}>
                  {clock(t).slice(0, 5)}
                </span>
              ))}
            </div>
          </div>
          {LANES.filter((x2) => lanes.has(x2.lane)).map((ln) => (
            <div key={ln.lane} className={`tl-lane lane-${ln.lane}`}>
              <span className="lane-name">
                <Icon name={ln.icon} size={14} /> {lang === 'tr' ? ln.tr : ln.en}
              </span>
              <div className="lane-track">
                {visible
                  .filter((e) => e.lane === ln.lane)
                  .map((e) => {
                    const related = sel?.chain !== undefined && e.chain === sel.chain
                    const past = cursor !== null && e.t <= cursor
                    return (
                      <button
                        key={e.id}
                        className={`tl-event sev-${e.sev} ${sel?.id === e.id ? 'on' : ''} ${related ? 'related' : ''} ${cursor !== null && !past ? 'future' : ''}`}
                        style={{ left: `${x(e.t)}%` }}
                        onClick={() => setSel(e)}
                        aria-label={`${clock(e.t)} ${e.title}`}
                        title={`${clock(e.t)} · ${e.title}`}
                      />
                    )
                  })}
              </div>
            </div>
          ))}
          {cursor !== null && <div className="tl-cursor" style={{ left: `calc(var(--lane-label) + (100% - var(--lane-label)) * ${x(cursor) / 100})` }} />}
        </section>

        <aside className="tl-side panel">
          {sel ? (
            <>
              <div className="eyebrow">{l('Selected event', 'Seçili olay')}</div>
              <h3>{sel.title}</h3>
              <p className="mono">{clock(sel.t)} UTC</p>
              <div className="row-gap">
                <Pill>{sel.sev}</Pill>
                <Pill tone="neutral">{sel.lane}</Pill>
              </div>
              <dl>
                <dt>{l('Source', 'Kaynak')}</dt>
                <dd>{sel.source}</dd>
                <dt>{l('Attack chain', 'Saldırı zinciri')}</dt>
                <dd>{sel.chain ?? '—'}</dd>
              </dl>
              <div className="panel-title sub">{l('Correlated events', 'İlişkili olaylar')}</div>
              <ul className="rel-list">
                {TIMELINE.filter((e) => e.chain === sel.chain && e.id !== sel.id).map((e) => (
                  <li key={e.id}>
                    <button className="link" onClick={() => setSel(e)}>
                      <span className="mono">{clock(e.t).slice(0, 5)}</span> {e.title}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="muted small">{l('Original timestamps and time zones are preserved next to UTC.', 'Orijinal zaman damgaları ve saat dilimleri UTC değerinin yanında korunur.')}</p>
            </>
          ) : (
            <p className="muted">{l('Select an event', 'Bir olay seçin')}</p>
          )}
        </aside>
      </div>
    </div>
  )
}
