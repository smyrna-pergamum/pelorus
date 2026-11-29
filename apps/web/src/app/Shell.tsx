import type { ReactNode } from 'react'
import type { Me } from '../api/types'
import { useI18n } from '../i18n'
import { Emblem } from '../ui/Emblem'
import { Icon } from '../ui/Icon'
import { GROUPS, MODES, modeById, type StyleId } from './modes'
import { routeHref, type Route } from './router'
import type { Density } from './density'
import { SettingsMenu } from './SettingsMenu'
import type { StylePref } from './stylePref'

interface Props {
  readonly route: Route
  readonly me: Me | undefined
  readonly demo: boolean
  readonly stylePref: StylePref
  readonly onStylePref: (p: StylePref) => void
  readonly density: Density
  readonly onDensity: (d: Density) => void
  readonly onSignOut: (() => void) | null
  readonly children: ReactNode
}

const GROUP_ORDER = ['operations', 'forensics', 'intelligence', 'governance'] as const

export function Shell({ route, me, demo, stylePref, onStylePref, density, onDensity, onSignOut, children }: Props) {
  const { lang, setLang, l } = useI18n()
  const active: StyleId | null = route.kind === 'workspace' ? route.id : null
  const title = active ? modeById(active).name[lang] : l('Modules & License', 'Modüller ve Lisans')

  return (
    <div className="shell">
      <aside className="sidebar" aria-label={l('Main navigation', 'Ana gezinme')}>
        <a className="brand" href={routeHref({ kind: 'workspace', id: 'soc' })}>
          <Emblem size={34} />
          <span className="brand-text">
            <strong>PELORUS</strong>
            <small>DFIR PLATFORM</small>
          </span>
        </a>
        <nav>
          {GROUP_ORDER.map((g) => (
            <div key={g} className="nav-group">
              <div className="nav-label">{GROUPS[g][lang]}</div>
              {MODES.filter((m) => m.group === g).map((m) => (
                <a
                  key={m.id}
                  href={routeHref({ kind: 'workspace', id: m.id })}
                  className={active === m.id ? 'nav-item on' : 'nav-item'}
                  aria-current={active === m.id ? 'page' : undefined}
                  title={m.style[lang]}
                >
                  <Icon name={m.icon} />
                  <span className="nav-text">{m.name[lang]}</span>
                </a>
              ))}
            </div>
          ))}
          <div className="nav-group">
            <div className="nav-label">{l('Administration', 'Yönetim')}</div>
            <a href={routeHref({ kind: 'modules' })} className={route.kind === 'modules' ? 'nav-item on' : 'nav-item'}>
              <Icon name="module" />
              <span className="nav-text">{l('Modules & License', 'Modüller ve Lisans')}</span>
            </a>
          </div>
        </nav>
        <div className="sidebar-foot">
          <div className="avatar" aria-hidden>
            {(me?.display_name ?? '··')
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div className="who">
            <b>{me?.display_name ?? '…'}</b>
            <small>{me?.roles.join(', ')}</small>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumb">
            <span className="muted">PELORUS /</span> <strong>{title}</strong>
            {demo && (
              <span className="demo-flag" title={l('Synthetic data, runs entirely in your browser', 'Sentetik veri, tamamen tarayıcınızda çalışır')}>
                {l('Live demo', 'Canlı demo')}
              </span>
            )}
          </div>
          <div className="top-tools">
            <label className="style-picker">
              <Icon name="palette" size={16} />
              <span className="sr-only">{l('Interface style', 'Arayüz stili')}</span>
              <select
                value={stylePref}
                onChange={(e) => onStylePref(e.target.value as StylePref)}
                aria-label={l('Interface style', 'Arayüz stili')}
              >
                <option value="auto">{l('Style: per workspace', 'Stil: alana göre')}</option>
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.style[lang]}
                  </option>
                ))}
              </select>
            </label>
            <button className="ghost icon-btn" onClick={() => setLang(lang === 'en' ? 'tr' : 'en')} aria-label="Language / Dil">
              {lang === 'en' ? 'TR' : 'EN'}
            </button>
            <SettingsMenu
              me={me}
              demo={demo}
              stylePref={stylePref}
              onStylePref={onStylePref}
              density={density}
              onDensity={onDensity}
              onSignOut={onSignOut}
            />
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  )
}
