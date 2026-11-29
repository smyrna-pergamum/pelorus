import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Client } from '../../api/client'
import { DETECTION_TREND, ENDPOINTS, EVENTS, type LogEvent } from '../../demo/data'
import { useI18n } from '../../i18n'
import { AreaChart, Sparkline } from '../../ui/charts'
import { Icon } from '../../ui/Icon'
import { Card, DemoBadge, Kpi, Meter, Pill } from '../../ui/primitives'

const SEV_COUNTS = { critical: 5, high: 12, medium: 15, low: 6 } as const

/** Rotates the demo event list so the feed visibly "streams". */
function useLiveFeed(intervalMs = 4000): readonly LogEvent[] {
  const [offset, setOffset] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setOffset((o) => (o + 1) % EVENTS.length), intervalMs)
    return () => window.clearInterval(t)
  }, [intervalMs])
  return Array.from({ length: 7 }, (_, i) => EVENTS[(EVENTS.length - 1 - i + offset) % EVENTS.length]).filter(
    (e): e is LogEvent => e !== undefined,
  )
}

export function SocCommandCenter({ client }: { readonly client: Client }) {
  const { l } = useI18n()
  const cases = useQuery({ queryKey: ['cases'], queryFn: () => client.listCases() })
  const feed = useLiveFeed()
  const open = cases.data?.data.filter((c) => c.status !== 'closed').length
  const critical = cases.data?.data.filter((c) => c.severity === 'critical' && c.status !== 'closed').length
  const online = ENDPOINTS.filter((e) => e.status === 'online').length

  return (
    <div className="soc-grid">
      <div className="kpi-row">
        <Kpi label={l('Open cases', 'Açık vakalar')} value={open?.toString() ?? '…'} delta={l(`${critical ?? 0} critical`, `${critical ?? 0} kritik`)} tone="critical" icon="briefcase">
          <Sparkline values={[3, 4, 4, 6, 5, 7, 8]} />
        </Kpi>
        <Kpi label={l('Active detections', 'Aktif tespitler')} value="38" delta={l('+12 in last hour', 'son saatte +12')} tone="high" icon="alert">
          <Sparkline values={DETECTION_TREND.detections} />
        </Kpi>
        <Kpi label={l('Endpoints online', 'Çevrim içi uç nokta')} value={`${online}/${ENDPOINTS.length}`} delta={l('2 backends: agent + Velociraptor', '2 arka uç: ajan + Velociraptor')} tone="ok" icon="server">
          <Sparkline values={[6, 6, 5, 6, 5, 5, 5]} />
        </Kpi>
        <Kpi label={l('Evidence verified', 'Doğrulanmış delil')} value="99.9%" delta="SHA-256 + Ed25519" tone="info" icon="shield">
          <Sparkline values={[97, 98, 99, 99, 100, 99, 100]} />
        </Kpi>
        <Kpi label="MTTD / MTTR" value="4.2m / 38m" delta={l('−15% vs last week', 'geçen haftaya göre −%15')} tone="accent" icon="clock" />
      </div>

      <Card className="span-8" title={l('Detection activity', 'Tespit etkinliği')} meta={l('Last 24 hours', 'Son 24 saat')} actions={<DemoBadge label="demo" />}>
        <AreaChart
          labels={DETECTION_TREND.labels}
          series={[
            { label: l('Detections', 'Tespitler'), values: DETECTION_TREND.detections, className: 's-accent' },
            { label: l('Investigations', 'İncelemeler'), values: DETECTION_TREND.investigations, className: 's-accent2' },
          ]}
        />
      </Card>

      <Card className="span-4" title={l('Severity', 'Önem dağılımı')} meta={l('Severity ≠ confidence', 'Önem ≠ güven')}>
        <div className="sev-bars">
          {(Object.keys(SEV_COUNTS) as (keyof typeof SEV_COUNTS)[]).map((k) => (
            <div key={k} className="sev-row">
              <Pill>{k}</Pill>
              <Meter value={(SEV_COUNTS[k] / 38) * 100} tone={k === 'low' ? 'info' : k} label={k} />
              <b>{SEV_COUNTS[k]}</b>
            </div>
          ))}
        </div>
      </Card>

      <Card className="span-7" title={l('Live event stream', 'Canlı olay akışı')} meta={<span className="live-dot">{l('streaming', 'akıyor')}</span>}>
        <ul className="feed">
          {feed.map((e, i) => (
            <li key={`${e.id}-${i}`} className={`feed-item sev-${e.level}`}>
              <Icon name={e.level === 'critical' ? 'alert' : e.channel === 'Operational' ? 'activity' : 'shield'} size={16} />
              <div>
                <b>{e.message}</b>
                <small className="muted">
                  {e.host} · {e.provider} · {e.eventId} · {e.ts.slice(11, 19)}Z
                </small>
              </div>
              <Pill>{e.level}</Pill>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="span-5" title={l('Fleet status', 'Uç nokta durumu')} meta={l('Native agent & Velociraptor', 'Yerel ajan ve Velociraptor')}>
        <div className="fleet">
          {ENDPOINTS.map((e) => (
            <div key={e.host} className={`fleet-cell risk-${e.risk} ${e.status}`} title={`${e.host} · ${e.osName}`}>
              <Icon name={e.os === 'linux' ? 'server' : 'laptop'} size={16} />
              <b>{e.host}</b>
              <small>
                {e.backend === 'velociraptor' ? 'Velociraptor' : 'pelorus-agent'} · {e.status === 'online' ? e.lastSeen : l('offline', 'çevrim dışı')}
              </small>
            </div>
          ))}
        </div>
        <div className="backend-status">
          <span>
            <i className="dot ok" /> pelorus-agent <small className="muted">3</small>
          </span>
          <span>
            <i className="dot ok" /> Velociraptor <small className="muted">3 · API mTLS</small>
          </span>
        </div>
      </Card>
    </div>
  )
}
