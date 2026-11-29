import type { Client } from './client'
import { ApiError } from './client'
import { NEXT_STATUS, type Case, type CaseStatus, type Me, type ModulesResponse, type Severity } from './types'

/**
 * In-browser implementation of the API client for the public demo
 * ("Try it online"). Mirrors server rules that matter to the UI:
 * validation, lifecycle transitions, closed cases read-only, newest first.
 * Nothing leaves the browser; data resets on reload.
 */

const TENANT = '0190a000-0000-7000-8000-00000000de30'
const USER = '0190a000-0000-7000-8000-0000000000d1'

const SEED: readonly [string, Severity, CaseStatus, number][] = [
  ['Suspicious PowerShell activity on WIN-DC-01', 'critical', 'investigating', 0.4],
  ['Possible credential dumping (LSASS access)', 'high', 'containment', 1.2],
  ['Unusual outbound connection from SRV-WEB-03', 'high', 'open', 2.5],
  ['Persistence mechanism detected on WIN-HR-014', 'medium', 'new', 20],
  ['Malicious attachment executed on WS-DEV-008', 'low', 'closed', 72],
]

function seedCases(now: number): Case[] {
  return SEED.map(([title, severity, status, hoursAgo], i) => {
    const ts = new Date(now - hoursAgo * 3_600_000).toISOString()
    return {
      id: `0190a000-0000-7000-8000-0000000c0${142 - i}`,
      tenant_id: TENANT,
      title,
      description: null,
      severity,
      status,
      created_by: USER,
      created_at: ts,
      updated_at: ts,
    }
  })
}

const ALL_MODULES: ModulesResponse['modules'] = [
  ['identity_access', 'Identity & Access Management', 'core'],
  ['tenant_management', 'Tenant Management', 'core'],
  ['licensing', 'Licensing & Entitlements', 'core'],
  ['audit', 'Audit Management', 'core'],
  ['case_management', 'Case Management', 'core'],
  ['endpoint_management', 'Endpoint Management', 'core'],
  ['policy_management', 'Policy Management', 'core'],
  ['notifications', 'Notifications', 'core'],
  ['collection', 'Collection Engine', 'dfir'],
  ['evidence_management', 'Evidence Management', 'dfir'],
  ['analysis', 'Analysis Engine', 'dfir'],
  ['windows_forensics', 'Windows Forensics', 'dfir'],
  ['linux_forensics', 'Linux Forensics', 'dfir'],
  ['macos_forensics', 'macOS Forensics', 'dfir'],
  ['memory_forensics', 'Memory Forensics', 'dfir'],
  ['disk_forensics', 'Disk & Filesystem Forensics', 'dfir'],
  ['malware_analysis', 'Malware Analysis', 'dfir'],
  ['network_forensics', 'Network Forensics', 'dfir'],
  ['reporting', 'Reporting Engine', 'dfir'],
  ['detection', 'Detection Engine', 'intelligence'],
  ['timeline', 'Timeline Engine', 'intelligence'],
  ['correlation', 'Correlation Engine', 'intelligence'],
  ['threat_intelligence', 'Threat Intelligence', 'intelligence'],
  ['threat_hunting', 'Threat Hunting', 'intelligence'],
  ['mitre_attack', 'MITRE ATT&CK Mapping', 'intelligence'],
  ['ai_investigation', 'AI Investigation', 'intelligence'],
  ['response', 'Response & Approval', 'enterprise'],
  ['compliance', 'Compliance & Governance', 'enterprise'],
  ['distributed_workers', 'Distributed Workers', 'enterprise'],
].map(([id, name, group]) => ({
  id: id as string,
  name: name as string,
  version: '0.1.0',
  group: group as ModulesResponse['modules'][number]['group'],
  active: true,
  reason: null,
  capabilities: [],
}))

const ME: Me = {
  id: USER,
  tenant_id: TENANT,
  display_name: 'Demo Incident Commander',
  roles: ['incident_commander'],
  permissions: ['case.close', 'case.create', 'case.read', 'case.update', 'module.read'],
}

function invalid(field: string, reason: string): ApiError {
  return new ApiError(422, 'VALIDATION_ERROR', 'Validation failed', { field, reason })
}

export function createDemoClient(now: () => number = Date.now): Client {
  let cases = seedCases(now())

  const find = (id: string): Case => {
    const c = cases.find((x) => x.id === id)
    if (!c) throw new ApiError(404, 'NOT_FOUND', 'Resource not found')
    return c
  }

  return {
    me: async () => ME,
    modules: async () => ({
      license: { edition: 'enterprise', customer: 'Demo', state: 'demo', valid_until: null },
      modules: ALL_MODULES,
    }),
    listCases: async (limit = 50, offset = 0) => ({
      data: cases.slice(offset, offset + limit),
      meta: { total: cases.length, limit, offset },
    }),
    createCase: async (input) => {
      const title = input.title.trim()
      if (!title) throw invalid('title', 'must not be empty')
      if (title.length > 300) throw invalid('title', 'must be at most 300 characters')
      const ts = new Date(now()).toISOString()
      const created: Case = {
        id: crypto.randomUUID(),
        tenant_id: TENANT,
        title,
        description: input.description?.trim() || null,
        severity: input.severity,
        status: 'new',
        created_by: USER,
        created_at: ts,
        updated_at: ts,
      }
      cases = [created, ...cases]
      return created
    },
    transitionCase: async (id, status) => {
      const current = find(id)
      const allowed = NEXT_STATUS[current.status] === status || (current.status !== 'closed' && status === 'closed')
      if (!allowed) throw new ApiError(409, 'CONFLICT', `invalid case transition ${current.status} -> ${status}`)
      const next: Case = { ...current, status, updated_at: new Date(now()).toISOString() }
      cases = cases.map((c) => (c.id === id ? next : c))
      return next
    },
  }
}
