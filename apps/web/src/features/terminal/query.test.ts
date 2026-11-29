import { describe, expect, it } from 'vitest'
import { EVENTS } from '../../demo/data'
import { matches, parseQuery, toCsv, toXml } from './query'

describe('log query language', () => {
  it('parses fields and free text', () => {
    const q = parseQuery('level:critical host:WIN-DC-01 lsass')
    expect(q.terms).toEqual({ level: ['critical'], host: ['win-dc-01'] })
    expect(q.text).toEqual(['lsass'])
    expect(q.errors).toEqual([])
  })

  it('reports unknown fields instead of silently ignoring them', () => {
    expect(parseQuery('colour:red').errors).toEqual(['unknown field "colour"'])
  })

  it('ANDs keys and ORs repeated values', () => {
    const lsass = EVENTS.filter((e) => matches(e, parseQuery('level:critical lsass')))
    expect(lsass.map((e) => e.eventId)).toEqual([10])
    const either = EVENTS.filter((e) => matches(e, parseQuery('id:4688 id:1102')))
    expect(either.map((e) => e.eventId).sort()).toEqual([1102, 4688])
  })

  it('empty query matches everything', () => {
    expect(EVENTS.every((e) => matches(e, parseQuery('')))).toBe(true)
  })

  it('escapes XML and CSV', () => {
    const e = EVENTS[4]
    if (!e) throw new Error('fixture')
    expect(toXml({ ...e, host: 'a<b' })).toContain('<Computer>a&lt;b</Computer>')
    expect(toCsv([{ ...e, message: 'x, "y"' }]).split('\n')[1]).toContain('"x, ""y"""')
  })
})
