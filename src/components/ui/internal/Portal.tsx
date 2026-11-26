'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const noopSubscribe = () => () => {}

/** true on the client after hydration, false during SSR / static export. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

/** Renders children into document.body (client only). */
export function Portal({ children }: { children: ReactNode }) {
  const isClient = useIsClient()
  return isClient ? createPortal(children, document.body) : null
}
