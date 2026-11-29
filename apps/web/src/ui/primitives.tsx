import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type Tone = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'ok' | 'neutral' | 'accent'

export function toneOf(value: string): Tone {
  const v = value.toLowerCase()
  if (v === 'critical' || v === 'malicious' || v === 'failed' || v === 'revoked') return 'critical'
  if (v === 'high' || v === 'suspicious' || v === 'offline' || v === 'pending') return 'high'
  if (v === 'medium' || v === 'review' || v === 'investigating' || v === 'containment' || v === 'eradication') return 'medium'
  if (v === 'low' || v === 'info' || v === 'new' || v === 'open' || v === 'recovery' || v === 'queued') return 'info'
  if (v === 'online' || v === 'verified' || v === 'clean' || v === 'closed' || v === 'completed' || v === 'approved' || v === 'healthy' || v === 'pass')
    return 'ok'
  return 'neutral'
}

export function Pill({ tone, children }: { readonly tone?: Tone; readonly children: ReactNode }) {
  const t = tone ?? (typeof children === 'string' ? toneOf(children) : 'neutral')
  return <span className={`pill tone-${t}`}>{children}</span>
}

interface CardProps {
  readonly title?: ReactNode
  readonly meta?: ReactNode
  readonly actions?: ReactNode
  readonly className?: string
  readonly children: ReactNode
}

export function Card({ title, meta, actions, className = '', children }: CardProps) {
  return (
    <section className={`card ${className}`}>
      {(title || meta || actions) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {meta && <div className="muted small">{meta}</div>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

interface KpiProps {
  readonly label: string
  readonly value: string
  readonly delta?: string
  readonly tone?: Tone
  readonly icon?: IconName
  readonly children?: ReactNode
}

export function Kpi({ label, value, delta, tone = 'neutral', icon, children }: KpiProps) {
  return (
    <div className={`kpi tone-${tone}`}>
      <div className="kpi-top">
        <span>{label}</span>
        {icon && (
          <span className="kpi-icon">
            <Icon name={icon} size={16} />
          </span>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      {delta && <div className="kpi-delta">{delta}</div>}
      {children}
    </div>
  )
}

export function Meter({ value, tone = 'accent', label }: { readonly value: number; readonly tone?: Tone; readonly label?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="meter" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`meter-fill tone-${tone}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function DemoBadge({ label }: { readonly label: string }) {
  return (
    <span className="demo-badge" title={label}>
      DEMO
    </span>
  )
}
