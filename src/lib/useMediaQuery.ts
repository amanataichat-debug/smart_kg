'use client'
import { useCallback, useSyncExternalStore } from 'react'

/** Reactive `matchMedia` that is safe during hydration (server value until mounted). */
export function useMediaQuery(query: string, serverValue = false) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => serverValue)
}
