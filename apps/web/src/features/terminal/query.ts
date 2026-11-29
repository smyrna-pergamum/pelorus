import type { LogEvent } from '../../demo/data'

/**
 * Tiny log query language:  `level:critical host:WIN-DC-01 id:4688 lsass`
 * Keys: level, host, provider, channel, user, id. Bare words match the message.
 * Repeating a key ORs its values; different keys AND together.
 */
export interface ParsedQuery {
  readonly terms: Readonly<Record<string, readonly string[]>>
  readonly text: readonly string[]
  readonly errors: readonly string[]
}

const KEYS = ['level', 'host', 'provider', 'channel', 'user', 'id'] as const

export function parseQuery(q: string): ParsedQuery {
  const terms: Record<string, string[]> = {}
  const text: string[] = []
  const errors: string[] = []
  for (const tok of q.trim().split(/\s+/).filter(Boolean)) {
    const m = /^([a-z]+):(.+)$/i.exec(tok)
    if (!m) {
      text.push(tok.toLowerCase())
      continue
    }
    const key = (m[1] ?? '').toLowerCase()
    const val = (m[2] ?? '').toLowerCase()
    if (!(KEYS as readonly string[]).includes(key)) {
      errors.push(`unknown field "${key}"`)
      continue
    }
    terms[key] = [...(terms[key] ?? []), val]
  }
  return { terms, text, errors }
}

function field(e: LogEvent, key: string): string {
  switch (key) {
    case 'level':
      return e.level
    case 'host':
      return e.host
    case 'provider':
      return e.provider
    case 'channel':
      return e.channel
    case 'user':
      return e.user
    case 'id':
      return String(e.eventId)
    default:
      return ''
  }
}

export function matches(e: LogEvent, q: ParsedQuery): boolean {
  for (const [key, vals] of Object.entries(q.terms)) {
    const v = field(e, key).toLowerCase()
    if (!vals.some((x) => v.includes(x))) return false
  }
  const hay = `${e.message} ${Object.values(e.fields).join(' ')}`.toLowerCase()
  return q.text.every((t) => hay.includes(t))
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function toXml(e: LogEvent): string {
  const data = Object.entries(e.fields)
    .map(([k, v]) => `    <Data Name="${esc(k)}">${esc(v)}</Data>`)
    .join('\n')
  return [
    '<Event>',
    '  <System>',
    `    <Provider Name="${esc(e.provider)}"/>`,
    `    <EventID>${e.eventId}</EventID>`,
    `    <TimeCreated SystemTime="${e.ts}"/>`,
    `    <Channel>${esc(e.channel)}</Channel>`,
    `    <Computer>${esc(e.host)}</Computer>`,
    '  </System>',
    '  <EventData>',
    data,
    '  </EventData>',
    '</Event>',
  ].join('\n')
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function toCsv(events: readonly LogEvent[]): string {
  const head = 'timestamp,event_id,level,host,user,provider,message'
  const rows = events.map((e) => [e.ts, String(e.eventId), e.level, e.host, e.user, e.provider, e.message].map(csvCell).join(','))
  return [head, ...rows].join('\n')
}
