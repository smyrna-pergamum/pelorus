import { describe, expect, it } from 'vitest'
import type { Case } from '../../api/types'
import { formatHours, phaseIndex, sla } from './sla'

const base: Case = {
  id: '1',
  tenant_id: 't',
  title: 'x',
  description: null,
  severity: 'critical',
  status: 'open',
  created_by: 'u',
  created_at: '2026-11-29T10:00:00Z',
  updated_at: '2026-11-29T10:00:00Z',
}

describe('sla', () => {
  it('computes remaining time against the severity target', () => {
    const s = sla(base, Date.parse('2026-11-29T12:00:00Z'))
    expect(s?.remainingHours).toBeCloseTo(2)
    expect(s?.breached).toBe(false)
  })

  it('flags breaches', () => {
    const s = sla(base, Date.parse('2026-11-29T15:00:00Z'))
    expect(s?.breached).toBe(true)
    expect(s?.pctUsed).toBe(100)
  })

  it('has no SLA for closed cases', () => {
    expect(sla({ ...base, status: 'closed' }, Date.now())).toBeNull()
  })

  it('formats durations', () => {
    expect(formatHours(0.5)).toBe('30m')
    expect(formatHours(3.25)).toBe('3.3h')
    expect(formatHours(72)).toBe('3d')
  })

  it('orders lifecycle phases', () => {
    expect(phaseIndex('new')).toBeLessThan(phaseIndex('closed'))
  })
})
