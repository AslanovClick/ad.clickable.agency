'use client'

import { useEffect, useRef, type RefObject } from 'react'

/**
 * Stack of open overlays (Modal, Drawer, Menu, popovers). Only the topmost
 * layer reacts to Escape / Tab, so a Menu inside a Modal closes first.
 * A widget that handles Escape itself (MultiSelect list) calls
 * `e.preventDefault()`, and the layer ignores that key press.
 */
const stack: number[] = []
let seq = 0

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'

export function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.closest('[inert]') && el.getAttribute('aria-hidden') !== 'true',
  )
}

export interface LayerOptions {
  containerRef: RefObject<HTMLElement | null>
  /** Called on Escape when this layer is on top and nothing inside handled the key. */
  onEscape?: () => void
  /** Keep Tab focus inside the container. */
  trapFocus?: boolean
  /** Move focus into the container on open (initialFocusRef or first focusable). */
  autoFocus?: boolean
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Return focus to the previously focused element on close. */
  restoreFocus?: boolean
  /** Tab behaviour for non-trapping layers (e.g. Menu closes on Tab). */
  onTab?: () => void
}

export function useLayer(active: boolean, opts: LayerOptions): void {
  const optsRef = useRef(opts)
  useEffect(() => {
    optsRef.current = opts
  })

  useEffect(() => {
    if (!active) return
    const id = ++seq
    stack.push(id)
    const previous = document.activeElement as HTMLElement | null
    const isTop = () => stack[stack.length - 1] === id

    const focusInitial = () => {
      const { containerRef, initialFocusRef, autoFocus } = optsRef.current
      const root = containerRef.current
      if (!autoFocus) return true
      if (!root) return false
      if (root.contains(document.activeElement)) return true
      const target = initialFocusRef?.current ?? focusableIn(root)[0] ?? root
      target.focus({ preventScroll: true })
      return true
    }
    let raf = 0
    if (!focusInitial() && typeof requestAnimationFrame === 'function') {
      raf = requestAnimationFrame(() => focusInitial())
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTop()) return
      const o = optsRef.current
      if (e.key === 'Escape') {
        if (e.defaultPrevented || !o.onEscape) return
        e.preventDefault()
        o.onEscape()
        return
      }
      if (e.key !== 'Tab') return
      if (o.onTab) {
        o.onTab()
        return
      }
      const root = o.containerRef.current
      if (!o.trapFocus || !root) return
      const items = focusableIn(root)
      if (items.length === 0) {
        e.preventDefault()
        root.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement as HTMLElement | null
      if (!current || !root.contains(current)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (e.shiftKey && current === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && current === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown)
      const i = stack.indexOf(id)
      if (i >= 0) stack.splice(i, 1)
      if (optsRef.current.restoreFocus && previous && previous.isConnected) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [active])
}

/** Calls `handler` on pointer-down outside all given elements while active. */
export function useOutsidePointer(
  active: boolean,
  refs: Array<RefObject<HTMLElement | null>>,
  handler: () => void,
): void {
  const latest = useRef({ refs, handler })
  useEffect(() => {
    latest.current = { refs, handler }
  })

  useEffect(() => {
    if (!active) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (latest.current.refs.some((r) => r.current?.contains(target))) return
      latest.current.handler()
    }
    document.addEventListener('mousedown', onDown, true)
    document.addEventListener('touchstart', onDown, true)
    return () => {
      document.removeEventListener('mousedown', onDown, true)
      document.removeEventListener('touchstart', onDown, true)
    }
  }, [active])
}

let scrollLocks = 0
let savedBody: { overflow: string; paddingRight: string } | null = null

/** Locks page scroll while active (ref-counted for stacked overlays). */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return
    const body = document.body
    if (scrollLocks === 0) {
      const scrollbar = window.innerWidth - document.documentElement.clientWidth
      savedBody = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
      body.style.overflow = 'hidden'
      if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
    }
    scrollLocks++
    return () => {
      scrollLocks--
      if (scrollLocks === 0 && savedBody) {
        body.style.overflow = savedBody.overflow
        body.style.paddingRight = savedBody.paddingRight
        savedBody = null
      }
    }
  }, [active])
}
