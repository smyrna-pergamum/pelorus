import { useState } from 'react'
import { isStyleId, type StyleId } from './modes'

/** 'auto' = each workspace uses its own style; otherwise one style everywhere. */
export type StylePref = 'auto' | StyleId

const KEY = 'pelorus.style'

function read(): StylePref {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'auto' || (v !== null && isStyleId(v))) return v
  } catch {
    /* storage unavailable */
  }
  return 'auto'
}

export function useStylePref(): [StylePref, (p: StylePref) => void] {
  const [pref, setPref] = useState<StylePref>(read)
  const update = (p: StylePref) => {
    setPref(p)
    try {
      localStorage.setItem(KEY, p)
    } catch {
      /* storage unavailable: preference lasts for this session */
    }
  }
  return [pref, update]
}

export function effectiveStyle(pref: StylePref, workspace: StyleId | null): StyleId {
  if (pref !== 'auto') return pref
  return workspace ?? 'cases'
}
