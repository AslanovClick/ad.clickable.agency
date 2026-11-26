'use client'

import { useSyncExternalStore } from 'react'

/** full: sidebar 264px (≥1280) · rail: icons only, 72px (768–1279) · mobile: drawer (≤767). */
export type ShellMode = 'full' | 'rail' | 'mobile'

const RAIL_QUERY = '(max-width: 1279px)'
const MOBILE_QUERY = '(max-width: 767px)'

function hasMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

function subscribe(onChange: () => void): () => void {
  if (!hasMatchMedia()) return () => {}
  const lists = [window.matchMedia(RAIL_QUERY), window.matchMedia(MOBILE_QUERY)]
  lists.forEach((l) => l.addEventListener('change', onChange))
  return () => lists.forEach((l) => l.removeEventListener('change', onChange))
}

function snapshot(): ShellMode {
  if (!hasMatchMedia()) return 'full'
  if (window.matchMedia(MOBILE_QUERY).matches) return 'mobile'
  if (window.matchMedia(RAIL_QUERY).matches) return 'rail'
  return 'full'
}

/**
 * Current layout mode. CSS media queries draw the layout (no flash on first paint);
 * this hook only switches behaviour (tooltips and fly-out groups in the rail).
 * 'full' on the server and where matchMedia is missing (jsdom).
 */
export function useShellMode(): ShellMode {
  return useSyncExternalStore(subscribe, snapshot, () => 'full')
}
