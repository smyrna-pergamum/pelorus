import type { EvidenceItem } from '../../demo/data'

/** Deterministic pseudo-bytes derived from the evidence hash (demo hex view). */
export function sampleBytes(item: EvidenceItem, count = 256): number[] {
  const seed = item.sha256
  const header: Record<EvidenceItem['kind'], number[]> = {
    file: [0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00],
    eventlog: [0x45, 0x6c, 0x66, 0x46, 0x69, 0x6c, 0x65, 0x00],
    pcap: [0xd4, 0xc3, 0xb2, 0xa1, 0x02, 0x00, 0x04, 0x00],
    memory: [0x50, 0x41, 0x47, 0x45, 0x44, 0x55, 0x36, 0x34],
    disk: [0x45, 0x56, 0x46, 0x09, 0x0d, 0x0a, 0xff, 0x00],
    triage: [0x7b, 0x22, 0x70, 0x69, 0x64, 0x22, 0x3a, 0x34],
  }
  const out = [...header[item.kind]]
  for (let i = out.length; i < count; i++) {
    const a = parseInt(seed[(i * 2) % 64] ?? '0', 16)
    const b = parseInt(seed[(i * 7 + 3) % 64] ?? '0', 16)
    out.push(((a << 4) | b) ^ (i * 31) % 256)
  }
  return out
}

export function hexDump(bytes: readonly number[], width = 16): string[] {
  const lines: string[] = []
  for (let off = 0; off < bytes.length; off += width) {
    const row = bytes.slice(off, off + width)
    const hex = row.map((b) => b.toString(16).padStart(2, '0')).join(' ')
    const ascii = row.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('')
    lines.push(`${off.toString(16).padStart(8, '0')}  ${hex.padEnd(width * 3 - 1)}  |${ascii}|`)
  }
  return lines
}

export function stringsFor(item: EvidenceItem): string[] {
  switch (item.kind) {
    case 'file':
      return ['!This program cannot be run in DOS mode.', '.text', '.rdata', 'UpdSvcHost', 'http://91.219.236.12:8443/c', 'CreateServiceW', 'VirtualAllocEx', 'WriteProcessMemory', 'kernel32.dll', 'advapi32.dll']
    case 'eventlog':
      return ['ElfFile', 'Microsoft-Windows-Security-Auditing', 'S-1-5-21-…-1104', 'powershell.exe', '-EncodedCommand', 'lsass.exe', 'UpdSvcHost']
    case 'pcap':
      return ['185.220.101.4', 'TLSv1.2 ClientHello', 'SNI: cdn-update-check.example', 'GET /c HTTP/1.1', '91.219.236.12']
    case 'memory':
      return ['powershell.exe -nop -w hidden -enc', 'sekurlsa', 'lsass.exe', 'MZ', 'UpdSvcHost', 'IEX(New-Object Net.WebClient)']
    default:
      return ['{"pid":4832,"name":"powershell.exe","ppid":2210}', '{"pid":712,"name":"lsass.exe"}', '{"pid":2210,"name":"explorer.exe"}']
  }
}
