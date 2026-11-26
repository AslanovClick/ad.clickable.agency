'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import type { FormatKey } from '@/lib/data/types'

/**
 * Session-only media of the ad block form. Video files are never written to the
 * store (localStorage): the draft keeps the file name, and the File lives here
 * as an object URL, keyed by `{format}:{block id | new}:{slot}`, so the previews
 * can play it during this visit. URLs are revoked when replaced, cleared, or
 * when the last form component of that scope unmounts.
 */
export type MediaSlot = 'logo' | 'logoSafari' | 'video'

interface MediaEntry {
  url: string
  name: string
}

const entries = new Map<string, MediaEntry>()
const listeners = new Set<() => void>()
const scopeUsers = new Map<string, number>()
let version = 0

function emit() {
  version += 1
  for (const l of listeners) l()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

const getVersion = () => version

const keyOf = (scope: string, slot: MediaSlot) => `${scope}:${slot}`

function revoke(url: string) {
  try {
    URL.revokeObjectURL(url)
  } catch {
    // jsdom / old browsers
  }
}

/** Keeps `file` for this scope and slot (revoking the previous URL); returns its object URL. */
export function setMedia(scope: string, slot: MediaSlot, file: File): string | null {
  let url: string
  try {
    url = URL.createObjectURL(file)
  } catch {
    return null
  }
  const key = keyOf(scope, slot)
  const prev = entries.get(key)
  if (prev) revoke(prev.url)
  entries.set(key, { url, name: file.name })
  emit()
  return url
}

export function clearMedia(scope: string, slot: MediaSlot) {
  const key = keyOf(scope, slot)
  const prev = entries.get(key)
  if (!prev) return
  revoke(prev.url)
  entries.delete(key)
  emit()
}

function clearScope(scope: string) {
  let changed = false
  for (const [key, entry] of entries) {
    if (key.startsWith(`${scope}:`)) {
      revoke(entry.url)
      entries.delete(key)
      changed = true
    }
  }
  if (changed) emit()
}

/** Object URL of the file in this slot, only while it is still the file named in the draft. */
export function useMediaUrl(scope: string, slot: MediaSlot, name: string | null | undefined): string | null {
  useSyncExternalStore(subscribe, getVersion, getVersion)
  if (!name) return null
  const entry = entries.get(keyOf(scope, slot))
  return entry && entry.name === name ? entry.url : null
}

/**
 * Media scope of the current form (`{format}:{?id | new}`). Every component that
 * calls it keeps the scope alive; the URLs are revoked after the last one unmounts
 * (deferred, so a StrictMode remount does not lose them).
 */
export function useMediaScope(format: FormatKey): string {
  const params = useSearchParams()
  const id = params?.get('id')
  const scope = `${format}:${id && /^\d+$/.test(id) ? id : 'new'}`
  useEffect(() => {
    scopeUsers.set(scope, (scopeUsers.get(scope) ?? 0) + 1)
    return () => {
      const left = (scopeUsers.get(scope) ?? 1) - 1
      scopeUsers.set(scope, left)
      if (left > 0) return
      window.setTimeout(() => {
        if ((scopeUsers.get(scope) ?? 0) === 0) {
          scopeUsers.delete(scope)
          clearScope(scope)
        }
      }, 0)
    }
  }, [scope])
  return scope
}

/** Reads the duration of a video file via a temporary <video> element (null when unknown). */
export function readVideoDuration(url: string, onDone: (seconds: number | null) => void): () => void {
  if (typeof document === 'undefined') return () => {}
  const video = document.createElement('video')
  let done = false
  const finish = (v: number | null) => {
    if (done) return
    done = true
    video.removeAttribute('src')
    try {
      video.load()
    } catch {
      // ignore
    }
    onDone(v)
  }
  video.preload = 'metadata'
  video.muted = true
  video.onloadedmetadata = () => {
    const d = video.duration
    finish(Number.isFinite(d) && d > 0 ? Math.round(d) : null)
  }
  video.onerror = () => finish(null)
  video.src = url
  return () => {
    done = true
    video.onloadedmetadata = null
    video.onerror = null
  }
}
