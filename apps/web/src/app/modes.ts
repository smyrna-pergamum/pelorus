import type { IconName } from '../ui/Icon'

/**
 * The eight PELORUS interface styles. Each style is both a visual theme
 * (CSS tokens in styles/modes.css, keyed by `data-style`) and the home of one
 * workspace. Users either let each workspace use its own style ("auto") or pin
 * one style for the whole application.
 */
export type StyleId = 'soc' | 'forensics' | 'graph' | 'cases' | 'terminal' | 'light' | 'timeline' | 'ai'

export interface ModeDef {
  readonly id: StyleId
  readonly icon: IconName
  readonly group: 'operations' | 'forensics' | 'intelligence' | 'governance'
  readonly name: { readonly en: string; readonly tr: string }
  readonly style: { readonly en: string; readonly tr: string }
  readonly blurb: { readonly en: string; readonly tr: string }
}

export const MODES: readonly ModeDef[] = [
  {
    id: 'soc',
    icon: 'radar',
    group: 'operations',
    name: { en: 'Command Center', tr: 'Komuta Merkezi' },
    style: { en: 'SOC Command Center', tr: 'SOC Komuta Merkezi' },
    blurb: { en: 'Live events, critical alerts, fleet health and KPIs.', tr: 'Canlı olaylar, kritik alarmlar, uç nokta sağlığı ve KPI\'lar.' },
  },
  {
    id: 'cases',
    icon: 'briefcase',
    group: 'operations',
    name: { en: 'Cases', tr: 'Vakalar' },
    style: { en: 'Enterprise Case Management', tr: 'Kurumsal Vaka Yönetimi' },
    blurb: { en: 'Case register, lifecycle, owners, SLA and linked evidence.', tr: 'Vaka kaydı, yaşam döngüsü, sorumlular, SLA ve bağlı deliller.' },
  },
  {
    id: 'forensics',
    icon: 'layers',
    group: 'forensics',
    name: { en: 'Forensics Workstation', tr: 'Adli Çalışma İstasyonu' },
    style: { en: 'Digital Forensics Workstation', tr: 'Dijital Adli Bilişim İstasyonu' },
    blurb: { en: 'Evidence explorer, analysis canvas, metadata and custody.', tr: 'Delil gezgini, analiz alanı, üst veri ve gözetim zinciri.' },
  },
  {
    id: 'terminal',
    icon: 'terminal',
    group: 'forensics',
    name: { en: 'Log Analysis', tr: 'Log Analizi' },
    style: { en: 'Technical Analyst / Terminal', tr: 'Teknik Analist / Terminal' },
    blurb: { en: 'Query console, filterable logs, JSON / XML / CSV views.', tr: 'Sorgu konsolu, filtrelenebilir loglar, JSON / XML / CSV görünümleri.' },
  },
  {
    id: 'timeline',
    icon: 'timeline',
    group: 'forensics',
    name: { en: 'Timeline', tr: 'Zaman Çizelgesi' },
    style: { en: 'Timeline Investigation', tr: 'Zaman Çizelgesi İncelemesi' },
    blurb: { en: 'Multi-lane reconstruction with correlation highlighting.', tr: 'Korelasyon vurgulu çok şeritli olay yeniden kurgusu.' },
  },
  {
    id: 'graph',
    icon: 'graph',
    group: 'intelligence',
    name: { en: 'Investigation Graph', tr: 'İnceleme Grafiği' },
    style: { en: 'Investigation Graph', tr: 'İnceleme Grafiği' },
    blurb: { en: 'Process → file → network → user relations, IOC and ATT&CK.', tr: 'Süreç → dosya → ağ → kullanıcı ilişkileri, IOC ve ATT&CK.' },
  },
  {
    id: 'ai',
    icon: 'sparkles',
    group: 'intelligence',
    name: { en: 'AI Investigation', tr: 'YZ İnceleme' },
    style: { en: 'AI Investigation Workspace', tr: 'YZ İnceleme Çalışma Alanı' },
    blurb: { en: 'Evidence-grounded assistant with confidence and approvals.', tr: 'Güven seviyeli ve onay adımlı, delile dayalı asistan.' },
  },
  {
    id: 'light',
    icon: 'report',
    group: 'governance',
    name: { en: 'Reports & Compliance', tr: 'Raporlar ve Uyum' },
    style: { en: 'Clean Enterprise Light', tr: 'Sade Kurumsal Açık' },
    blurb: { en: 'Management view, reports, integrity and compliance posture.', tr: 'Yönetim görünümü, raporlar, bütünlük ve uyum durumu.' },
  },
]

export const GROUPS = {
  operations: { en: 'Operations', tr: 'Operasyon' },
  forensics: { en: 'Forensics', tr: 'Adli Bilişim' },
  intelligence: { en: 'Intelligence', tr: 'İstihbarat' },
  governance: { en: 'Governance', tr: 'Yönetişim' },
} as const

export function isStyleId(v: string): v is StyleId {
  return MODES.some((m) => m.id === v)
}

export function modeById(id: StyleId): ModeDef {
  const m = MODES.find((x) => x.id === id)
  if (!m) throw new Error(`unknown mode ${id}`)
  return m
}
