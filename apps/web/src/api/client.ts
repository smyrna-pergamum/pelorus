import type { ApiErrorBody, Case, CaseStatus, Me, ModulesResponse, Paged, Severity } from './types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: unknown = undefined,
    readonly requestId: string | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function isErrorBody(v: unknown): v is ApiErrorBody {
  return typeof v === 'object' && v !== null && 'error' in v && typeof (v as ApiErrorBody).error?.code === 'string'
}

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

/**
 * Thin, typed API client. The bearer token is held in memory by the caller;
 * v0.1 uses development tokens, OIDC + PKCE replaces them in CT-011.
 */
export function createClient(getToken: () => string | null, fetcher: Fetcher = (i, n) => fetch(i, n)) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' }
    const token = getToken()
    if (token) headers.authorization = `Bearer ${token}`
    const init: RequestInit = { method, headers }
    if (body !== undefined) {
      headers['content-type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    let res: Response
    try {
      res = await fetcher(`/api/v1${path}`, init)
    } catch (cause) {
      throw new ApiError(0, 'NETWORK', 'API is unreachable', cause)
    }
    const text = await res.text()
    const parsed: unknown = text ? safeJson(text) : null
    if (!res.ok) {
      const requestId = res.headers.get('x-request-id')
      if (isErrorBody(parsed)) {
        throw new ApiError(res.status, parsed.error.code, parsed.error.message, parsed.error.details, requestId)
      }
      throw new ApiError(res.status, 'HTTP_ERROR', `HTTP ${res.status}`, undefined, requestId)
    }
    return parsed as T
  }

  return {
    me: () => request<Me>('GET', '/users/me'),
    modules: () => request<ModulesResponse>('GET', '/modules'),
    listCases: (limit = 50, offset = 0) => request<Paged<Case>>('GET', `/cases?limit=${limit}&offset=${offset}`),
    createCase: (input: { title: string; description?: string; severity: Severity }) =>
      request<Case>('POST', '/cases', input),
    transitionCase: (id: string, status: CaseStatus) =>
      request<Case>('POST', `/cases/${encodeURIComponent(id)}/transition`, { status }),
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export type Client = ReturnType<typeof createClient>
