import type { Case, CaseStatus, Severity } from '../../api/types'

/** Response-time targets per severity (hours). Policy-driven in CT-050; defaults here. */
export const SLA_HOURS: Readonly<Record<Severity, number>> = { critical: 4, high: 24, medium: 72, low: 168, info: 336 }

export interface SlaState {
  readonly remainingHours: number
  readonly breached: boolean
  readonly pctUsed: number
}

export function sla(c: Case, now: number): SlaState | null {
  if (c.status === 'closed') return null
  const target = SLA_HOURS[c.severity]
  const elapsed = (now - Date.parse(c.created_at)) / 3_600_000
  return { remainingHours: target - elapsed, breached: elapsed > target, pctUsed: Math.min(100, (elapsed / target) * 100) }
}

export function formatHours(h: number): string {
  const abs = Math.abs(h)
  if (abs < 1) return `${Math.round(abs * 60)}m`
  if (abs < 48) return `${abs.toFixed(abs < 10 ? 1 : 0)}h`
  return `${Math.round(abs / 24)}d`
}

export const PHASES: readonly CaseStatus[] = ['new', 'open', 'investigating', 'containment', 'eradication', 'recovery', 'closed']

export function phaseIndex(s: CaseStatus): number {
  return PHASES.indexOf(s)
}
