import { describe, expect, it } from 'vitest'
import { MODES } from './modes'
import { DEFAULT_ROUTE, parseRoute, routeHref } from './router'

describe('router', () => {
  it('round-trips every workspace route', () => {
    for (const m of MODES) {
      const r = { kind: 'workspace', id: m.id } as const
      expect(parseRoute(routeHref(r))).toEqual(r)
    }
  })

  it('parses the modules route', () => {
    expect(parseRoute('#/modules')).toEqual({ kind: 'modules' })
  })

  it('falls back to the command center for unknown or empty hashes', () => {
    expect(parseRoute('')).toEqual(DEFAULT_ROUTE)
    expect(parseRoute('#/does-not-exist')).toEqual(DEFAULT_ROUTE)
    expect(parseRoute('#/<script>')).toEqual(DEFAULT_ROUTE)
  })

  it('defines exactly eight distinct modes', () => {
    expect(new Set(MODES.map((m) => m.id)).size).toBe(8)
  })
})
