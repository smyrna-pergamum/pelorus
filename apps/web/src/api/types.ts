// Mirrors schemas/openapi/pelorus.v1.yaml. Generated client replaces this in CT-017.

export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical'
export type CaseStatus = 'new' | 'open' | 'investigating' | 'containment' | 'eradication' | 'recovery' | 'closed'

export const SEVERITIES: readonly Severity[] = ['info', 'low', 'medium', 'high', 'critical']

export const NEXT_STATUS: Readonly<Record<CaseStatus, CaseStatus | null>> = {
  new: 'open',
  open: 'investigating',
  investigating: 'containment',
  containment: 'eradication',
  eradication: 'recovery',
  recovery: 'closed',
  closed: null,
}

export interface Case {
  readonly id: string
  readonly tenant_id: string
  readonly title: string
  readonly description: string | null
  readonly severity: Severity
  readonly status: CaseStatus
  readonly created_by: string
  readonly created_at: string
  readonly updated_at: string
}

export interface Paged<T> {
  readonly data: readonly T[]
  readonly meta: { readonly total: number; readonly limit: number; readonly offset: number }
}

export interface Me {
  readonly id: string
  readonly tenant_id: string
  readonly display_name: string
  readonly roles: readonly string[]
  readonly permissions: readonly string[]
}

export interface ModuleInfo {
  readonly id: string
  readonly name: string
  readonly version: string
  readonly group: 'core' | 'dfir' | 'intelligence' | 'enterprise'
  readonly active: boolean
  readonly reason: string | null
  readonly capabilities: readonly string[]
}

export interface ModulesResponse {
  readonly license: { readonly edition: string; readonly customer: string; readonly state: string; readonly valid_until: string | null }
  readonly modules: readonly ModuleInfo[]
}

export interface ApiErrorBody {
  readonly error: { readonly code: string; readonly message: string; readonly details?: unknown }
}
