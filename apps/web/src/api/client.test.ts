import { describe, expect, it } from 'vitest'
import { ApiError, createClient, type Fetcher } from './client'

function respond(status: number, body: unknown, headers: Record<string, string> = {}): Fetcher {
  return async () => new Response(body === null ? '' : JSON.stringify(body), { status, headers })
}

describe('api client', () => {
  it('sends the bearer token and JSON body', async () => {
    let seen: RequestInit | undefined
    let url = ''
    const client = createClient(
      () => 'secret',
      async (i, init) => {
        url = i
        seen = init
        return new Response(JSON.stringify({ id: '1' }), { status: 201 })
      },
    )
    await client.createCase({ title: 'x', severity: 'high' })
    expect(url).toBe('/api/v1/cases')
    expect((seen?.headers as Record<string, string>).authorization).toBe('Bearer secret')
    expect(seen?.body).toBe(JSON.stringify({ title: 'x', severity: 'high' }))
  })

  it('omits the authorization header without a token', async () => {
    let headers: Record<string, string> = {}
    const client = createClient(
      () => null,
      async (_i, init) => {
        headers = init?.headers as Record<string, string>
        return new Response('{}', { status: 200 })
      },
    )
    await client.me()
    expect(headers.authorization).toBeUndefined()
  })

  it('maps the standard error envelope to ApiError', async () => {
    const client = createClient(
      () => 't',
      respond(403, { error: { code: 'FORBIDDEN', message: 'Missing permission', details: { permission: 'case.create' } } }, { 'x-request-id': 'req-1' }),
    )
    const err = await client.createCase({ title: 'x', severity: 'low' }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 403, code: 'FORBIDDEN', requestId: 'req-1', details: { permission: 'case.create' } })
  })

  it('reports network failures distinctly', async () => {
    const client = createClient(() => 't', async () => {
      throw new TypeError('failed to fetch')
    })
    await expect(client.me()).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
  })

  it('encodes ids in paths', async () => {
    let url = ''
    const client = createClient(() => 't', async (i) => {
      url = i
      return new Response('{}', { status: 200 })
    })
    await client.transitionCase('a/b', 'open')
    expect(url).toBe('/api/v1/cases/a%2Fb/transition')
  })
})
