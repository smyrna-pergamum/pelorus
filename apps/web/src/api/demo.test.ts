import { describe, expect, it } from 'vitest'
import { ApiError } from './client'
import { createDemoClient } from './demo'

describe('demo client', () => {
  it('seeds cases newest first', async () => {
    const c = createDemoClient(() => Date.parse('2026-11-29T15:00:00Z'))
    const page = await c.listCases()
    expect(page.meta.total).toBe(5)
    const times = page.data.map((x) => Date.parse(x.created_at))
    expect([...times].sort((a, b) => b - a)).toEqual(times)
  })

  it('creates validated cases at the top of the list', async () => {
    const c = createDemoClient()
    await expect(c.createCase({ title: '   ', severity: 'low' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    const created = await c.createCase({ title: '  Beacon to rare domain ', severity: 'high' })
    expect(created.title).toBe('Beacon to rare domain')
    expect(created.status).toBe('new')
    expect((await c.listCases()).data[0]?.id).toBe(created.id)
  })

  it('enforces the lifecycle like the server', async () => {
    const c = createDemoClient()
    const created = await c.createCase({ title: 'x', severity: 'low' })
    await expect(c.transitionCase(created.id, 'recovery')).rejects.toBeInstanceOf(ApiError)
    expect((await c.transitionCase(created.id, 'open')).status).toBe('open')
    expect((await c.transitionCase(created.id, 'closed')).status).toBe('closed')
    await expect(c.transitionCase(created.id, 'investigating')).rejects.toMatchObject({ status: 409 })
  })

  it('returns 404 for unknown ids', async () => {
    await expect(createDemoClient().transitionCase('nope', 'open')).rejects.toMatchObject({ status: 404 })
  })
})
