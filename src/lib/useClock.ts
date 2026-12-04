'use client'
import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 1000)
  return () => clearInterval(id)
}
const currentSecond = () => Math.floor(Date.now() / 1000)

/** Current Unix second, ticking. 0 on the server and during hydration, so markup always matches. */
export function useSecond() {
  return useSyncExternalStore(subscribe, currentSecond, () => 0)
}

const pad = (n: number) => String(n).padStart(2, '0')
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const hhmmss = (d: Date) => `${hhmm(d)}:${pad(d.getSeconds())}`
