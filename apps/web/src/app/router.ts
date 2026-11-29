import { useEffect, useState } from 'react'
import { isStyleId, type StyleId } from './modes'

/** Hash routes work on any static host (GitHub Pages demo included). */
export type Route = { readonly kind: 'workspace'; readonly id: StyleId } | { readonly kind: 'modules' }

export const DEFAULT_ROUTE: Route = { kind: 'workspace', id: 'soc' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split(/[?/]/)[0] ?? ''
  if (path === 'modules') return { kind: 'modules' }
  if (isStyleId(path)) return { kind: 'workspace', id: path }
  return DEFAULT_ROUTE
}

export function routeHref(route: Route): string {
  return route.kind === 'modules' ? '#/modules' : `#/${route.id}`
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}
