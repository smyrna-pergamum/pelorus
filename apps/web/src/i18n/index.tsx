import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'en' | 'tr'

const dict = {
  en: {
    tagline: 'Digital Forensics & Incident Response',
    signIn: 'Sign in',
    signOut: 'Sign out',
    devToken: 'Development access token',
    devTokenHint: 'v0.1 development sign-in. Production uses your organisation’s SSO (OIDC).',
    cases: 'Cases',
    modules: 'Modules',
    newCase: 'New case',
    title: 'Title',
    description: 'Description',
    severity: 'Severity',
    status: 'Status',
    created: 'Created',
    create: 'Create case',
    advance: 'Advance to',
    noCases: 'No cases yet. Create the first one to start an investigation.',
    total: 'total',
    edition: 'Edition',
    licenseState: 'License',
    active: 'Active',
    inactive: 'Not licensed',
    loading: 'Loading…',
    retry: 'Retry',
  },
  tr: {
    tagline: 'Dijital Adli Bilişim ve Olay Müdahalesi',
    signIn: 'Giriş yap',
    signOut: 'Çıkış',
    devToken: 'Geliştirme erişim anahtarı',
    devTokenHint: 'v0.1 geliştirme girişi. Üretimde kurumunuzun SSO (OIDC) sistemi kullanılır.',
    cases: 'Vakalar',
    modules: 'Modüller',
    newCase: 'Yeni vaka',
    title: 'Başlık',
    description: 'Açıklama',
    severity: 'Önem derecesi',
    status: 'Durum',
    created: 'Oluşturulma',
    create: 'Vaka oluştur',
    advance: 'Sonraki aşama:',
    noCases: 'Henüz vaka yok. İncelemeye başlamak için ilk vakayı oluşturun.',
    total: 'toplam',
    edition: 'Sürüm',
    licenseState: 'Lisans',
    active: 'Etkin',
    inactive: 'Lisanslı değil',
    loading: 'Yükleniyor…',
    retry: 'Tekrar dene',
  },
} as const

export type MessageKey = keyof (typeof dict)['en']

interface I18n {
  readonly lang: Lang
  readonly setLang: (l: Lang) => void
  readonly t: (k: MessageKey) => string
  /** Inline bilingual text for workspace content: l('English', 'Türkçe'). */
  readonly l: (en: string, tr: string) => string
}

const Ctx = createContext<I18n | null>(null)

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('pelorus.lang')
    if (saved === 'en' || saved === 'tr') return saved
  } catch {
    /* storage unavailable */
  }
  return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en'
}

export function I18nProvider({ children }: { readonly children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang: (l) => {
        setLangState(l)
        try {
          localStorage.setItem('pelorus.lang', l)
        } catch {
          /* storage unavailable */
        }
      },
      t: (k) => dict[lang][k],
      l: (en, tr) => (lang === 'tr' ? tr : en),
    }),
    [lang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): I18n {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n must be used inside I18nProvider')
  return v
}
