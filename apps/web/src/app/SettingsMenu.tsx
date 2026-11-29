import { useEffect, useRef, useState } from 'react'
import type { Me } from '../api/types'
import { useI18n } from '../i18n'
import { Icon } from '../ui/Icon'
import type { Density } from './density'
import { MODES } from './modes'
import { routeHref } from './router'
import type { StylePref } from './stylePref'

interface Props {
  readonly me: Me | undefined
  readonly demo: boolean
  readonly stylePref: StylePref
  readonly onStylePref: (p: StylePref) => void
  readonly density: Density
  readonly onDensity: (d: Density) => void
  readonly onSignOut: (() => void) | null
}

export const APP_VERSION = '0.1.0-dev'

/** Top-right settings popover: appearance, language, account, data and about. */
export function SettingsMenu({ me, demo, stylePref, onStylePref, density, onDensity, onSignOut }: Props) {
  const { l, lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="settings" ref={root}>
      <button
        className={open ? 'ghost icon-btn on' : 'ghost icon-btn'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={l('Settings', 'Ayarlar')}
        title={l('Settings', 'Ayarlar')}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="settings" size={17} />
      </button>
      {open && (
        <div className="settings-pop" role="dialog" aria-label={l('Settings', 'Ayarlar')}>
          <div className="settings-head">
            <b>{l('Settings', 'Ayarlar')}</b>
            <button className="ghost icon-btn" onClick={() => setOpen(false)} aria-label={l('Close', 'Kapat')}>
              <Icon name="x" size={14} />
            </button>
          </div>

          <section>
            <h4>{l('Appearance', 'Görünüm')}</h4>
            <label>
              {l('Interface style', 'Arayüz stili')}
              <select value={stylePref} onChange={(e) => onStylePref(e.target.value as StylePref)}>
                <option value="auto">{l('Per workspace (recommended)', 'Alana göre (önerilen)')}</option>
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.style[lang]}
                  </option>
                ))}
              </select>
            </label>
            <div className="settings-row">
              <span>{l('Density', 'Yoğunluk')}</span>
              <div className="seg">
                {(['comfortable', 'compact'] as const).map((d) => (
                  <button key={d} className={density === d ? 'on' : ''} onClick={() => onDensity(d)} aria-pressed={density === d}>
                    {d === 'comfortable' ? l('Comfortable', 'Rahat') : l('Compact', 'Sıkı')}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section>
            <h4>{l('Language', 'Dil')}</h4>
            <div className="seg">
              {(['tr', 'en'] as const).map((x) => (
                <button key={x} className={lang === x ? 'on' : ''} onClick={() => setLang(x)} aria-pressed={lang === x}>
                  {x === 'tr' ? 'Türkçe' : 'English'}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h4>{l('Account', 'Hesap')}</h4>
            <div className="settings-account">
              <Icon name="user" size={16} />
              <div>
                <b>{me?.display_name ?? '…'}</b>
                <small className="muted">{me?.roles.join(', ')}</small>
              </div>
            </div>
            <small className="muted">
              {me?.permissions.length ?? 0} {l('permissions', 'yetki')} · {l('tenant', 'tenant')} <span className="mono">{me?.tenant_id.slice(-8)}</span>
            </small>
            {onSignOut && (
              <button className="ghost full" onClick={onSignOut}>
                <Icon name="logout" size={15} /> {l('Sign out', 'Çıkış yap')}
              </button>
            )}
          </section>

          {demo && (
            <section>
              <h4>{l('Demo data', 'Demo verisi')}</h4>
              <small className="muted">{l('Synthetic, runs only in this browser.', 'Sentetik; yalnızca bu tarayıcıda çalışır.')}</small>
              <button className="ghost full" onClick={() => window.location.reload()}>
                <Icon name="activity" size={15} /> {l('Reset demo', 'Demoyu sıfırla')}
              </button>
            </section>
          )}

          <section>
            <h4>{l('About', 'Hakkında')}</h4>
            <a className="settings-link" href={routeHref({ kind: 'modules' })} onClick={() => setOpen(false)}>
              <Icon name="module" size={15} /> {l('Modules & License', 'Modüller ve Lisans')}
            </a>
            <a className="settings-link" href="https://github.com/smyrna-pergamum/pelorus" target="_blank" rel="noreferrer noopener">
              <Icon name="link" size={15} /> {l('Documentation (GitHub)', 'Dokümantasyon (GitHub)')}
            </a>
            <small className="muted mono">PELORUS {APP_VERSION}{demo ? ' · demo' : ''}</small>
          </section>
        </div>
      )}
    </div>
  )
}
