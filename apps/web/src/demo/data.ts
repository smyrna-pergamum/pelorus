/**
 * Illustrative, synthetic investigation used by every workspace until the
 * corresponding backend modules exist (see ROADMAP). One coherent story:
 * case PEL-2026-0142 — encoded PowerShell on WIN-DC-01 → credential access →
 * outbound C2 beacon. No real hosts, users, hashes or customers.
 */

export type Sev = 'critical' | 'high' | 'medium' | 'low' | 'info'

export interface DemoEndpoint {
  readonly host: string
  readonly os: 'windows' | 'linux' | 'macos'
  readonly osName: string
  readonly ip: string
  readonly status: 'online' | 'offline'
  readonly risk: Sev
  readonly backend: 'pelorus-agent' | 'velociraptor'
  readonly lastSeen: string
}

export const ENDPOINTS: readonly DemoEndpoint[] = [
  { host: 'WIN-DC-01', os: 'windows', osName: 'Windows Server 2022', ip: '10.10.1.10', status: 'online', risk: 'critical', backend: 'velociraptor', lastSeen: '8s' },
  { host: 'WS-FIN-022', os: 'windows', osName: 'Windows 11 Enterprise', ip: '10.10.2.22', status: 'online', risk: 'high', backend: 'pelorus-agent', lastSeen: '12s' },
  { host: 'SRV-WEB-03', os: 'linux', osName: 'Ubuntu 24.04 LTS', ip: '10.10.3.15', status: 'online', risk: 'low', backend: 'pelorus-agent', lastSeen: '5s' },
  { host: 'WIN-HR-014', os: 'windows', osName: 'Windows 11 Enterprise', ip: '10.10.2.14', status: 'offline', risk: 'medium', backend: 'velociraptor', lastSeen: '3h' },
  { host: 'MAC-DES-007', os: 'macos', osName: 'macOS 15 Sequoia', ip: '10.10.5.7', status: 'online', risk: 'low', backend: 'velociraptor', lastSeen: '21s' },
  { host: 'LINUX-DB-01', os: 'linux', osName: 'Ubuntu Server 22.04', ip: '10.10.4.10', status: 'online', risk: 'info', backend: 'pelorus-agent', lastSeen: '2s' },
]

export interface LogEvent {
  readonly id: string
  readonly ts: string
  readonly eventId: number
  readonly provider: string
  readonly channel: string
  readonly level: Sev
  readonly host: string
  readonly user: string
  readonly message: string
  readonly fields: Readonly<Record<string, string>>
}

export const EVENTS: readonly LogEvent[] = [
  { id: 'e01', ts: '2026-11-29T14:15:40Z', eventId: 1102, provider: 'Microsoft-Windows-Eventlog', channel: 'Security', level: 'critical', host: 'WIN-DC-01', user: 'CORP\\svc_backup', message: 'The audit log was cleared', fields: { SubjectUserName: 'svc_backup', SubjectLogonId: '0x3e7a1' } },
  { id: 'e02', ts: '2026-11-29T14:22:05Z', eventId: 7045, provider: 'Service Control Manager', channel: 'System', level: 'medium', host: 'WIN-DC-01', user: 'SYSTEM', message: 'A service was installed: UpdSvcHost', fields: { ServiceName: 'UpdSvcHost', ImagePath: 'C:\\ProgramData\\upd\\update_service.exe', StartType: 'auto start' } },
  { id: 'e03', ts: '2026-11-29T14:29:10Z', eventId: 4624, provider: 'Microsoft-Windows-Security-Auditing', channel: 'Security', level: 'low', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'An account was successfully logged on (type 10)', fields: { LogonType: '10', IpAddress: '10.10.2.22', TargetUserName: 'j.doe' } },
  { id: 'e04', ts: '2026-11-29T14:31:52Z', eventId: 4104, provider: 'Microsoft-Windows-PowerShell', channel: 'Operational', level: 'high', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'Script block logged: -EncodedCommand JABjAD0ATgBlAHcA…', fields: { ScriptBlockId: '7c1f…', Path: '' } },
  { id: 'e05', ts: '2026-11-29T14:32:18Z', eventId: 4688, provider: 'Microsoft-Windows-Security-Auditing', channel: 'Security', level: 'critical', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'A new process has been created: powershell.exe -nop -w hidden -enc …', fields: { NewProcessName: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', ParentProcessName: 'C:\\Windows\\explorer.exe', NewProcessId: '0x12e0' } },
  { id: 'e06', ts: '2026-11-29T14:33:02Z', eventId: 10, provider: 'Microsoft-Windows-Sysmon', channel: 'Operational', level: 'critical', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'Process accessed lsass.exe (GrantedAccess 0x1010)', fields: { SourceImage: 'powershell.exe', TargetImage: 'lsass.exe', GrantedAccess: '0x1010' } },
  { id: 'e07', ts: '2026-11-29T14:33:47Z', eventId: 11, provider: 'Microsoft-Windows-Sysmon', channel: 'Operational', level: 'high', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'File created: C:\\Users\\Public\\d.tmp', fields: { TargetFilename: 'C:\\Users\\Public\\d.tmp', Image: 'powershell.exe' } },
  { id: 'e08', ts: '2026-11-29T14:34:30Z', eventId: 3, provider: 'Microsoft-Windows-Sysmon', channel: 'Operational', level: 'high', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'Network connection to 185.220.101.4:443', fields: { DestinationIp: '185.220.101.4', DestinationPort: '443', Image: 'powershell.exe' } },
  { id: 'e09', ts: '2026-11-29T14:36:12Z', eventId: 4698, provider: 'Microsoft-Windows-Security-Auditing', channel: 'Security', level: 'medium', host: 'WIN-DC-01', user: 'CORP\\j.doe', message: 'A scheduled task was created: \\Microsoft\\Windows\\UpdCheck', fields: { TaskName: '\\Microsoft\\Windows\\UpdCheck' } },
  { id: 'e10', ts: '2026-11-29T14:41:55Z', eventId: 4625, provider: 'Microsoft-Windows-Security-Auditing', channel: 'Security', level: 'medium', host: 'WS-FIN-022', user: 'CORP\\administrator', message: 'An account failed to log on (x14)', fields: { FailureReason: '%%2313', IpAddress: '10.10.1.10' } },
  { id: 'e11', ts: '2026-11-29T14:44:09Z', eventId: 5156, provider: 'Microsoft-Windows-Security-Auditing', channel: 'Security', level: 'info', host: 'SRV-WEB-03', user: 'www-data', message: 'Connection permitted 10.10.3.15 → 10.10.4.10:5432', fields: { Application: 'nginx' } },
  { id: 'e12', ts: '2026-11-29T14:48:21Z', eventId: 3, provider: 'Microsoft-Windows-Sysmon', channel: 'Operational', level: 'high', host: 'WIN-DC-01', user: 'SYSTEM', message: 'Network connection to 91.219.236.12:8443', fields: { DestinationIp: '91.219.236.12', DestinationPort: '8443', Image: 'update_service.exe' } },
]

export interface EvidenceItem {
  readonly id: string
  readonly name: string
  readonly kind: 'disk' | 'memory' | 'eventlog' | 'pcap' | 'file' | 'triage'
  readonly size: string
  readonly sha256: string
  readonly host: string
  readonly method: 'pelorus-agent' | 'velociraptor' | 'upload'
  readonly collected: string
  readonly verified: boolean
  readonly custody: readonly { readonly at: string; readonly actor: string; readonly action: string }[]
}

const custody = (h: string) => [
  { at: '14:52:10', actor: h === 'upload' ? 'm.kaya' : 'collector', action: 'collected' },
  { at: '14:52:31', actor: 'evidence_management', action: 'registered' },
  { at: '14:52:33', actor: 'evidence_management', action: 'verified' },
  { at: '15:04:12', actor: 'a.yilmaz', action: 'accessed' },
]

export const EVIDENCE: readonly EvidenceItem[] = [
  { id: 'EVD-008492', name: 'memory.raw', kind: 'memory', size: '8.2 GB', sha256: '3f7a9c21e0b4d58e6a1c9f02b7d3e4a5c6b8f9d0e1a2b3c4d5e6f708192a3b4c', host: 'WIN-DC-01', method: 'pelorus-agent', collected: '14:52', verified: true, custody: custody('agent') },
  { id: 'EVD-008491', name: 'Security.evtx', kind: 'eventlog', size: '124 MB', sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90', host: 'WIN-DC-01', method: 'velociraptor', collected: '14:50', verified: true, custody: custody('vr') },
  { id: 'EVD-008490', name: 'network.pcap', kind: 'pcap', size: '2.1 GB', sha256: '9e8d7c6b5a4938271605f4e3d2c1b0a99e8d7c6b5a4938271605f4e3d2c1b0a9', host: 'WS-FIN-022', method: 'upload', collected: '14:47', verified: true, custody: custody('upload') },
  { id: 'EVD-008489', name: 'update_service.exe', kind: 'file', size: '4.8 MB', sha256: '92da0c4417e58b2f6d31a9c07e45b8f21d6c3a9e0b7f4d2c8a1e5b9f3d7c0a11', host: 'WIN-DC-01', method: 'velociraptor', collected: '14:49', verified: true, custody: custody('vr') },
  { id: 'EVD-008488', name: 'running_processes.jsonl', kind: 'triage', size: '68 KB', sha256: '9cf8526396b43185d1fe6bd70779206c0e0b32cff968a0caac399d8f59db6dd2', host: 'WIN-DC-01', method: 'pelorus-agent', collected: '14:46', verified: true, custody: custody('agent') },
  { id: 'EVD-008487', name: 'disk_C.E01', kind: 'disk', size: '212 GB', sha256: '5b6c7d8e9f0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f6071829304', host: 'WIN-DC-01', method: 'upload', collected: '15:20', verified: false, custody: custody('upload').slice(0, 2) },
]

export type NodeKind = 'process' | 'file' | 'network' | 'user' | 'host' | 'ioc' | 'technique'

export interface GraphNode {
  readonly id: string
  readonly kind: NodeKind
  readonly label: string
  readonly detail: string
  readonly x: number
  readonly y: number
  readonly sev?: Sev
}

export interface GraphEdge {
  readonly from: string
  readonly to: string
  readonly label: string
}

export const GRAPH_NODES: readonly GraphNode[] = [
  { id: 'u1', kind: 'user', label: 'CORP\\j.doe', detail: 'Interactive RDP logon from WS-FIN-022 (4624, type 10)', x: 120, y: 120 },
  { id: 'h1', kind: 'host', label: 'WIN-DC-01', detail: 'Domain controller · Windows Server 2022 · Velociraptor client', x: 120, y: 330, sev: 'critical' },
  { id: 'p1', kind: 'process', label: 'explorer.exe', detail: 'PID 2210 · parent of the suspicious PowerShell', x: 320, y: 160 },
  { id: 'p2', kind: 'process', label: 'powershell.exe', detail: 'PID 4832 · -nop -w hidden -enc … (4688, 4104)', x: 500, y: 240, sev: 'critical' },
  { id: 'p3', kind: 'process', label: 'lsass.exe', detail: 'PID 712 · accessed with 0x1010 (Sysmon 10)', x: 700, y: 120, sev: 'high' },
  { id: 'f1', kind: 'file', label: 'd.tmp', detail: 'C:\\Users\\Public\\d.tmp · likely credential dump', x: 720, y: 290, sev: 'high' },
  { id: 'f2', kind: 'file', label: 'update_service.exe', detail: 'Unsigned PE32 · entropy 7.82 · installed as service UpdSvcHost', x: 500, y: 430, sev: 'critical' },
  { id: 'n1', kind: 'network', label: '185.220.101.4:443', detail: 'Outbound TLS beacon every 60s ± 5s', x: 880, y: 200, sev: 'high' },
  { id: 'n2', kind: 'network', label: '91.219.236.12:8443', detail: 'Outbound from update_service.exe', x: 730, y: 470, sev: 'high' },
  { id: 'i1', kind: 'ioc', label: 'IOC 92da0c…a11', detail: 'SHA-256 matched in tenant threat-intel feed', x: 300, y: 470 },
  { id: 't1', kind: 'technique', label: 'T1059.001', detail: 'Command and Scripting Interpreter: PowerShell', x: 330, y: 330 },
  { id: 't2', kind: 'technique', label: 'T1003.001', detail: 'OS Credential Dumping: LSASS Memory', x: 900, y: 360 },
  { id: 't3', kind: 'technique', label: 'T1543.003', detail: 'Create or Modify System Process: Windows Service', x: 640, y: 560 },
]

export const GRAPH_EDGES: readonly GraphEdge[] = [
  { from: 'u1', to: 'p1', label: 'logon' },
  { from: 'h1', to: 'p1', label: 'runs' },
  { from: 'p1', to: 'p2', label: 'spawned' },
  { from: 'p2', to: 'p3', label: 'opened handle' },
  { from: 'p2', to: 'f1', label: 'wrote' },
  { from: 'p2', to: 'n1', label: 'connected' },
  { from: 'p2', to: 'f2', label: 'dropped' },
  { from: 'f2', to: 'n2', label: 'connected' },
  { from: 'f2', to: 'i1', label: 'matches' },
  { from: 'p2', to: 't1', label: 'technique' },
  { from: 'p3', to: 't2', label: 'technique' },
  { from: 'f2', to: 't3', label: 'technique' },
]

export type Lane = 'process' | 'user' | 'network' | 'file' | 'registry'

export interface TimelineEvent {
  readonly id: string
  readonly lane: Lane
  /** Minutes after 14:10 UTC. */
  readonly t: number
  readonly title: string
  readonly sev: Sev
  readonly source: string
  readonly chain?: string
}

export const TIMELINE: readonly TimelineEvent[] = [
  { id: 't01', lane: 'registry', t: 5, title: 'Security audit log cleared (1102)', sev: 'critical', source: 'Security.evtx', chain: 'defense-evasion' },
  { id: 't02', lane: 'registry', t: 12, title: 'Service UpdSvcHost installed (7045)', sev: 'medium', source: 'System.evtx', chain: 'persistence' },
  { id: 't03', lane: 'user', t: 19, title: 'RDP logon CORP\\j.doe (4624/10)', sev: 'low', source: 'Security.evtx', chain: 'initial' },
  { id: 't04', lane: 'process', t: 21, title: 'Script block with -EncodedCommand (4104)', sev: 'high', source: 'PowerShell.evtx', chain: 'execution' },
  { id: 't05', lane: 'process', t: 22, title: 'powershell.exe spawned by explorer.exe (4688)', sev: 'critical', source: 'Security.evtx', chain: 'execution' },
  { id: 't06', lane: 'process', t: 23, title: 'Handle to lsass.exe 0x1010 (Sysmon 10)', sev: 'critical', source: 'Sysmon.evtx', chain: 'credential' },
  { id: 't07', lane: 'file', t: 24, title: 'C:\\Users\\Public\\d.tmp created', sev: 'high', source: 'Sysmon.evtx', chain: 'credential' },
  { id: 't08', lane: 'network', t: 24.5, title: 'TLS to 185.220.101.4:443', sev: 'high', source: 'network.pcap', chain: 'c2' },
  { id: 't09', lane: 'registry', t: 26, title: 'Scheduled task UpdCheck created (4698)', sev: 'medium', source: 'Security.evtx', chain: 'persistence' },
  { id: 't10', lane: 'network', t: 25.5, title: 'Beacon 185.220.101.4 (interval 60s)', sev: 'high', source: 'network.pcap', chain: 'c2' },
  { id: 't11', lane: 'user', t: 31, title: 'Failed logons on WS-FIN-022 ×14 (4625)', sev: 'medium', source: 'Security.evtx', chain: 'lateral' },
  { id: 't12', lane: 'file', t: 36, title: 'update_service.exe written (entropy 7.82)', sev: 'critical', source: 'MFT', chain: 'persistence' },
  { id: 't13', lane: 'network', t: 38, title: 'update_service.exe → 91.219.236.12:8443', sev: 'high', source: 'Sysmon.evtx', chain: 'c2' },
  { id: 't14', lane: 'process', t: 40, title: 'update_service.exe started as service', sev: 'high', source: 'Sysmon.evtx', chain: 'persistence' },
]

export const DETECTION_TREND = {
  labels: ['00:00', '04:00', '08:00', '12:00', '16:00', 'Now'],
  detections: [12, 9, 14, 11, 18, 16, 22, 19, 25, 21, 30, 38],
  investigations: [4, 3, 5, 6, 6, 7, 9, 8, 11, 10, 12, 14],
}

export interface Report {
  readonly id: string
  readonly title: string
  readonly kind: string
  readonly caseRef: string
  readonly date: string
  readonly status: 'draft' | 'approved' | 'review'
}

export const REPORTS: readonly Report[] = [
  { id: 'RPT-0086', title: 'Incident Investigation Summary', kind: 'Executive', caseRef: 'PEL-2026-0142', date: '2026-11-29', status: 'draft' },
  { id: 'RPT-0085', title: 'Endpoint Forensic Analysis', kind: 'Technical', caseRef: 'PEL-2026-0141', date: '2026-11-28', status: 'approved' },
  { id: 'RPT-0084', title: 'Chain of Custody Report', kind: 'Forensic', caseRef: 'PEL-2026-0141', date: '2026-11-28', status: 'approved' },
  { id: 'RPT-0083', title: 'Network Activity Review', kind: 'Technical', caseRef: 'PEL-2026-0139', date: '2026-11-27', status: 'review' },
  { id: 'RPT-0082', title: 'Monthly DFIR Posture — November', kind: 'Management', caseRef: '—', date: '2026-11-25', status: 'approved' },
]

export const COMPLIANCE = [
  { id: 'iso27001', name: 'ISO/IEC 27001 — A.5.24–5.28 incident management', score: 86 },
  { id: 'nis2', name: 'NIS2 — Art. 23 reporting obligations', score: 74 },
  { id: 'dora', name: 'DORA — ICT incident classification', score: 68 },
  { id: 'kvkk', name: 'KVKK / GDPR — breach notification evidence', score: 91 },
] as const
