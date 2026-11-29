import { describe, expect, it } from 'vitest'
import { EVIDENCE } from '../../demo/data'
import { hexDump, sampleBytes } from './viewers'

describe('forensics viewers', () => {
  it('starts executables with an MZ header and is deterministic', () => {
    const exe = EVIDENCE.find((e) => e.kind === 'file')
    if (!exe) throw new Error('fixture missing')
    const a = sampleBytes(exe)
    expect(a.slice(0, 2)).toEqual([0x4d, 0x5a])
    expect(sampleBytes(exe)).toEqual(a)
    expect(a.every((b) => b >= 0 && b <= 255)).toBe(true)
  })

  it('formats a canonical hex dump', () => {
    const lines = hexDump([0x4d, 0x5a, 0x00, 0x41])
    expect(lines[0]).toBe(`00000000  4d 5a 00 41${' '.repeat(36)}  |MZ.A|`)
  })
})
