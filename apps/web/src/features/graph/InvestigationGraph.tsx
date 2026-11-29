import { useRef, useState, type PointerEvent } from 'react'
import { GRAPH_EDGES, GRAPH_NODES, type GraphNode, type NodeKind } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Icon, type IconName } from '../../ui/Icon'
import { DemoBadge, Pill } from '../../ui/primitives'
import { clamp, neighbours, visibleEdges } from './graphModel'

const W = 1000
const H = 620
const KINDS: readonly { kind: NodeKind; icon: IconName; en: string; tr: string }[] = [
  { kind: 'user', icon: 'user', en: 'Users', tr: 'Kullanıcılar' },
  { kind: 'host', icon: 'server', en: 'Hosts', tr: 'Ana makineler' },
  { kind: 'process', icon: 'cpu', en: 'Processes', tr: 'Süreçler' },
  { kind: 'file', icon: 'file', en: 'Files', tr: 'Dosyalar' },
  { kind: 'network', icon: 'globe', en: 'Network', tr: 'Ağ' },
  { kind: 'ioc', icon: 'target', en: 'IOC', tr: 'IOC' },
  { kind: 'technique', icon: 'shield', en: 'ATT&CK', tr: 'ATT&CK' },
]
const iconOf = (k: NodeKind): IconName => KINDS.find((x) => x.kind === k)?.icon ?? 'target'

export function InvestigationGraph() {
  const { l, lang } = useI18n()
  const svg = useRef<SVGSVGElement>(null)
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>(() =>
    Object.fromEntries(GRAPH_NODES.map((n) => [n.id, { x: n.x, y: n.y }])),
  )
  const [kinds, setKinds] = useState<Set<NodeKind>>(() => new Set(KINDS.map((k) => k.kind)))
  const [selected, setSelected] = useState<string>('p2')
  const [drag, setDrag] = useState<string | null>(null)

  const nodes = GRAPH_NODES.filter((n) => kinds.has(n.kind))
  const edges = visibleEdges(GRAPH_NODES, GRAPH_EDGES, kinds)
  const focus = neighbours(selected, GRAPH_EDGES)
  const sel = GRAPH_NODES.find((n) => n.id === selected)

  function toSvg(e: PointerEvent): { x: number; y: number } | null {
    const ctm = svg.current?.getScreenCTM()
    if (!ctm) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return { x: clamp(p.x, 30, W - 30), y: clamp(p.y, 30, H - 30) }
  }

  function onMove(e: PointerEvent<SVGSVGElement>) {
    if (!drag) return
    const p = toSvg(e)
    if (p) setPos((prev) => ({ ...prev, [drag]: p }))
  }

  function toggle(k: NodeKind) {
    setKinds((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  }

  const at = (id: string) => pos[id] ?? { x: 0, y: 0 }

  return (
    <div className="graph-ws">
      <section className="graph-canvas panel">
        <div className="graph-toolbar">
          {KINDS.map((k) => (
            <button key={k.kind} className={kinds.has(k.kind) ? `chip k-${k.kind} on` : `chip k-${k.kind}`} onClick={() => toggle(k.kind)} aria-pressed={kinds.has(k.kind)}>
              <Icon name={k.icon} size={14} /> {lang === 'tr' ? k.tr : k.en}
            </button>
          ))}
          <span className="spacer" />
          <DemoBadge label="demo" />
        </div>
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="graph-svg"
          onPointerMove={onMove}
          onPointerUp={() => setDrag(null)}
          onPointerLeave={() => setDrag(null)}
          role="img"
          aria-label={l('Investigation graph — drag nodes to rearrange', 'İnceleme grafiği — düğümleri sürükleyerek düzenleyin')}
        >
          {edges.map((e) => {
            const a = at(e.from)
            const b = at(e.to)
            const hot = focus.has(e.from) && focus.has(e.to) && (e.from === selected || e.to === selected)
            return (
              <g key={`${e.from}-${e.to}`} className={hot ? 'edge hot' : 'edge'}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} textAnchor="middle">
                  {e.label}
                </text>
              </g>
            )
          })}
          {nodes.map((n: GraphNode) => {
            const p = at(n.id)
            const dim = !focus.has(n.id)
            return (
              <g
                key={n.id}
                className={`node k-${n.kind} ${n.sev ? `sev-${n.sev}` : ''} ${selected === n.id ? 'on' : ''} ${dim ? 'dim' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                onPointerDown={(e) => {
                  ;(e.currentTarget.ownerSVGElement as SVGSVGElement | null)?.setPointerCapture(e.pointerId)
                  setDrag(n.id)
                  setSelected(n.id)
                }}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelected(n.id)}
              >
                <circle r="24" />
                <foreignObject x="-10" y="-10" width="20" height="20" pointerEvents="none">
                  <Icon name={iconOf(n.kind)} size={20} />
                </foreignObject>
                <text y="42" textAnchor="middle">
                  {n.label}
                </text>
              </g>
            )
          })}
        </svg>
        <p className="muted small hint">{l('Drag nodes · click to focus · relations come from correlated evidence', 'Düğümleri sürükleyin · odaklanmak için tıklayın · ilişkiler ilişkilendirilmiş delillerden gelir')}</p>
      </section>

      <aside className="graph-side panel">
        {sel && (
          <>
            <div className="panel-title">
              <Icon name={iconOf(sel.kind)} size={16} /> {sel.label}
            </div>
            <p>{sel.detail}</p>
            <div className="row-gap">
              <Pill tone="neutral">{sel.kind}</Pill>
              {sel.sev && <Pill>{sel.sev}</Pill>}
            </div>
            <div className="panel-title sub">{l('Relations', 'İlişkiler')}</div>
            <ul className="rel-list">
              {GRAPH_EDGES.filter((e) => e.from === sel.id || e.to === sel.id).map((e) => {
                const other = GRAPH_NODES.find((n) => n.id === (e.from === sel.id ? e.to : e.from))
                return (
                  <li key={`${e.from}-${e.to}`}>
                    <button className="link" onClick={() => other && setSelected(other.id)}>
                      {e.from === sel.id ? '→' : '←'} {e.label} <b>{other?.label}</b>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="panel-title sub">{l('Provenance', 'Köken')}</div>
            <p className="muted small">{l('Each relation keeps references to its source records (Security.evtx, Sysmon, network.pcap).', 'Her ilişki kaynak kayıtlarına (Security.evtx, Sysmon, network.pcap) başvuruyu korur.')}</p>
          </>
        )}
      </aside>
    </div>
  )
}
