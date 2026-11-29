import { useState, type FormEvent } from 'react'
import { EVIDENCE } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Icon } from '../../ui/Icon'
import { DemoBadge, Meter, Pill } from '../../ui/primitives'
import { answer, type Answer } from './demoAssistant'

interface Msg {
  readonly who: 'user' | 'ai'
  readonly q?: string
  readonly a?: Answer
}

interface Rec {
  readonly id: string
  readonly en: string
  readonly tr: string
  readonly level: 'L1' | 'L2'
  state: 'pending' | 'approved' | 'rejected'
}

const FINDINGS = [
  { en: 'Encoded PowerShell from interactive session', tr: 'Etkileşimli oturumdan kodlanmış PowerShell', conf: 0.94, sev: 'critical', src: ['EVD-008491'] },
  { en: 'LSASS handle access consistent with credential dumping', tr: 'Kimlik bilgisi dökümüyle uyumlu LSASS erişimi', conf: 0.78, sev: 'critical', src: ['EVD-008491', 'EVD-008492'] },
  { en: 'Periodic TLS beacon (60 s ± 5 s) to rare IP', tr: 'Nadir IP\'ye periyodik TLS beacon (60 sn ± 5)', conf: 0.83, sev: 'high', src: ['EVD-008490'] },
  { en: 'Unsigned service binary with high entropy', tr: 'Yüksek entropili imzasız servis ikili dosyası', conf: 0.88, sev: 'high', src: ['EVD-008489'] },
] as const

const PROMPTS = [
  { en: 'Summarize the incident', tr: 'Olayı özetle' },
  { en: 'List IOCs', tr: 'IOC listesi' },
  { en: 'Map to MITRE ATT&CK', tr: 'MITRE ATT&CK eşlemesi' },
  { en: 'Any lateral movement?', tr: 'Yanal hareket var mı?' },
]

export function AiWorkspace() {
  const { l, lang } = useI18n()
  const [ctx, setCtx] = useState<Set<string>>(() => new Set(EVIDENCE.slice(0, 4).map((e) => e.id)))
  const [msgs, setMsgs] = useState<readonly Msg[]>([])
  const [input, setInput] = useState('')
  const [recs, setRecs] = useState<readonly Rec[]>([
    { id: 'r1', en: 'Collect Security.evtx from WS-FIN-022', tr: 'WS-FIN-022\'den Security.evtx topla', level: 'L1', state: 'pending' },
    { id: 'r2', en: 'Run memory analysis (malfind, netscan) on EVD-008492', tr: 'EVD-008492 üzerinde bellek analizi (malfind, netscan)', level: 'L1', state: 'pending' },
    { id: 'r3', en: 'Isolate WIN-DC-01 from the network', tr: 'WIN-DC-01\'i ağdan izole et', level: 'L2', state: 'pending' },
  ])
  const [audit, setAudit] = useState<readonly string[]>([])

  function ask(q: string, e?: FormEvent) {
    e?.preventDefault()
    const text = q.trim()
    if (!text) return
    setMsgs((m) => [...m, { who: 'user', q: text }, { who: 'ai', a: answer(text, ctx) }])
    setInput('')
  }

  function decide(id: string, state: 'approved' | 'rejected') {
    const r = recs.find((x) => x.id === id)
    setRecs((rs) => rs.map((x) => (x.id === id ? { ...x, state } : x)))
    if (r) setAudit((a) => [`${new Date().toISOString().slice(11, 19)} ${state} · ${lang === 'tr' ? r.tr : r.en}`, ...a])
  }

  function toggle(id: string) {
    setCtx((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  return (
    <div className="ai-ws">
      <aside className="ai-context panel">
        <div className="panel-title">{l('Investigation context', 'İnceleme bağlamı')}</div>
        <div className="ctx-case">
          <Icon name="briefcase" size={15} /> PEL-2026-0142 <Pill>critical</Pill>
        </div>
        <div className="panel-title sub">{l('Evidence in scope', 'Kapsamdaki deliller')}</div>
        {EVIDENCE.map((e) => (
          <label key={e.id} className="ctx-item">
            <input type="checkbox" checked={ctx.has(e.id)} onChange={() => toggle(e.id)} />
            <span className="mono">{e.id}</span>
            <small className="muted">{e.name}</small>
          </label>
        ))}
        <div className="panel-title sub">{l('Guardrails', 'Korumalar')}</div>
        <ul className="guard">
          <li><Icon name="check" size={13} /> {l('Local model · no data leaves the site', 'Yerel model · veri kurum dışına çıkmaz')}</li>
          <li><Icon name="check" size={13} /> {l('Read-only tools; every answer cites evidence', 'Salt okunur araçlar; her yanıt delile atıf yapar')}</li>
          <li><Icon name="x" size={13} /> {l('No shell, SQL or endpoint commands', 'Kabuk, SQL veya uç nokta komutu yok')}</li>
          <li><Icon name="lock" size={13} /> {l('Actions require human approval', 'İşlemler insan onayı gerektirir')}</li>
        </ul>
      </aside>

      <section className="ai-chat panel">
        <div className="chat-head">
          <Icon name="sparkles" /> <b>{l('Investigation assistant', 'İnceleme asistanı')}</b>
          <span className="muted small">{l('autonomy L1 · supervised', 'otonomi L1 · denetimli')}</span>
          <span className="spacer" />
          <DemoBadge label="demo" />
        </div>
        <div className="chat-log" aria-live="polite">
          {msgs.length === 0 && (
            <p className="muted">{l('Ask about the selected evidence. Answers are generated locally for this demo and cite evidence ids.', 'Seçili deliller hakkında soru sorun. Bu demoda yanıtlar yerelde üretilir ve delil kimliklerine atıf yapar.')}</p>
          )}
          {msgs.map((m, i) =>
            m.who === 'user' ? (
              <div key={i} className="bubble user">{m.q}</div>
            ) : (
              <div key={i} className="bubble ai">
                <p>{m.a ? m.a.text[lang] : ''}</p>
                {m.a && m.a.confidence > 0 && (
                  <div className="cite-row">
                    <span className="muted small">{l('confidence', 'güven')} {Math.round(m.a.confidence * 100)}%</span>
                    {m.a.cites.map((c) => (
                      <span key={c} className="cite mono">{c}</span>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
        </div>
        <div className="prompts">
          {PROMPTS.map((p) => (
            <button key={p.en} className="chip" onClick={() => ask(p[lang])}>
              {p[lang]}
            </button>
          ))}
        </div>
        <form className="chat-input" onSubmit={(e) => ask(input, e)}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={l('Ask about this investigation…', 'Bu inceleme hakkında sorun…')} aria-label={l('Question', 'Soru')} />
          <button type="submit" aria-label={l('Send', 'Gönder')}>
            <Icon name="send" size={16} />
          </button>
        </form>
      </section>

      <aside className="ai-findings panel">
        <div className="panel-title">{l('Findings', 'Bulgular')}</div>
        {FINDINGS.map((f) => (
          <div key={f.en} className="finding">
            <div className="row-gap">
              <Pill>{f.sev}</Pill>
              <b>{f[lang]}</b>
            </div>
            <Meter value={f.conf * 100} tone={f.conf > 0.85 ? 'ok' : 'high'} label="confidence" />
            <small className="muted">
              {l('confidence', 'güven')} {Math.round(f.conf * 100)}% · {f.src.join(', ')}
            </small>
          </div>
        ))}
        <div className="panel-title sub">{l('Recommended actions', 'Önerilen işlemler')}</div>
        {recs.map((r) => (
          <div key={r.id} className={`rec ${r.state}`}>
            <div>
              <Pill tone={r.level === 'L2' ? 'critical' : 'info'}>{r.level}</Pill> {lang === 'tr' ? r.tr : r.en}
            </div>
            {r.state === 'pending' ? (
              <div className="rec-actions">
                <button onClick={() => decide(r.id, 'approved')}>{l('Approve', 'Onayla')}</button>
                <button className="ghost" onClick={() => decide(r.id, 'rejected')}>{l('Reject', 'Reddet')}</button>
              </div>
            ) : (
              <Pill tone={r.state === 'approved' ? 'ok' : 'neutral'}>{r.state}</Pill>
            )}
          </div>
        ))}
        <p className="muted small">{l('L2 response actions are recommendations only in v0.x — approval records the decision, nothing is executed.', 'L2 müdahale işlemleri v0.x\'te yalnızca öneridir — onay kararı kaydeder, hiçbir şey çalıştırılmaz.')}</p>
        {audit.length > 0 && (
          <>
            <div className="panel-title sub">{l('Approval audit', 'Onay denetim kaydı')}</div>
            <ul className="audit-mini mono">
              {audit.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  )
}
