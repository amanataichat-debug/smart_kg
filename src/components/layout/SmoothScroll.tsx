'use client'
import Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * Smooth wheel scrolling for mouse and trackpad only. Phones and tablets keep native scrolling:
 * it is already smooth there, and skipping Lenis saves a permanent animation loop on weak devices.
 */
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = new Lenis({ lerp: 0.12, wheelMultiplier: 1, smoothWheel: true, autoRaf: true })
    lenis.current = l
    return () => {
      l.destroy()
      lenis.current = null
    }
  }, [])

  useEffect(() => {
    lenis.current?.scrollTo(0, { immediate: true })
  }, [pathname])

  return null
}
