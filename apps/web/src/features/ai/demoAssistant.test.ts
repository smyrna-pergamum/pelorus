import { describe, expect, it } from 'vitest'
import { EVIDENCE } from '../../demo/data'
import { answer } from './demoAssistant'

const all = new Set(EVIDENCE.map((e) => e.id))

describe('demo assistant contract', () => {
  it('answers with citations from the selected context only', () => {
    const a = answer('Please summarize the incident', all)
    expect(a.confidence).toBeGreaterThan(0.5)
    expect(a.cites.length).toBeGreaterThan(0)
    expect(a.cites.every((c) => all.has(c))).toBe(true)
  })

  it('refuses to guess when required evidence is not selected', () => {
    const a = answer('list the IOCs', new Set(['EVD-008491']))
    expect(a.confidence).toBe(0)
    expect(a.cites).toEqual([])
    expect(a.text.en).toMatch(/Insufficient context/)
  })

  it('drops citations that are not in context', () => {
    const ctx = new Set(['EVD-008491'])
    expect(answer('MITRE mapping', ctx).cites).toEqual(['EVD-008491'])
  })

  it('understands Turkish prompts', () => {
    expect(answer('olayı özetle', all).confidence).toBeGreaterThan(0)
  })

  it('falls back politely for unknown questions', () => {
    expect(answer('what is the weather', all).confidence).toBe(0)
  })
})
