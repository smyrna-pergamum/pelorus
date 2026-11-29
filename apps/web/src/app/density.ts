import { useEffect, useState } from 'react'

export type Density = 'comfortable' | 'compact'
const KEY = 'pelorus.density'

function read(): Density {
  try {
    return localStorage.getItem(KEY) === 'compact' ? 'compact' : 'comfortable'
  } catch {
    return 'comfortable'
  }
}

/** UI density preference, applied as <html data-density>. Per-browser convenience only. */
export function useDensity(): [Density, (d: Density) => void] {
  const [density, setDensity] = useState<Density>(read)
  useEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])
  const update = (d: Density) => {
    setDensity(d)
    try {
      localStorage.setItem(KEY, d)
    } catch {
      /* storage unavailable */
    }
  }
  return [density, update]
}
