'use client'

import { useEffect, useState } from 'react'

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Keeps an overlay mounted while its exit animation plays.
 * `state` drives `data-state` (open | closed) for CSS enter/exit animations.
 */
export function usePresence(
  open: boolean,
  exitMs = 200,
): { mounted: boolean; state: 'open' | 'closed' } {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open || !mounted) return
    const t = setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : exitMs)
    return () => clearTimeout(t)
  }, [open, mounted, exitMs])

  return { mounted: open || mounted, state: open ? 'open' : 'closed' }
}
