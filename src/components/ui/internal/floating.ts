'use client'

import { useCallback, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

export type Placement = 'bottom-start' | 'bottom-end' | 'bottom' | 'top' | 'right' | 'left'
export type Side = 'top' | 'bottom' | 'left' | 'right'

interface FloatingOptions {
  placement?: Placement
  offset?: number
  /** Floating element is at least as wide as the anchor. */
  matchWidth?: boolean
}

const MARGIN = 8

function initialSide(p: Placement): Side {
  if (p === 'top') return 'top'
  if (p === 'left' || p === 'right') return p
  return 'bottom'
}

/**
 * Positions a portal'd element (position: fixed) next to its anchor, flipping
 * when there is no room and clamping to the viewport. Recomputes on scroll,
 * resize and when either element changes size.
 */
export function useFloating(
  anchorRef: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  open: boolean,
  { placement = 'bottom-start', offset = 8, matchWidth = false }: FloatingOptions = {},
): { style: CSSProperties; side: Side } {
  const [pos, setPos] = useState<{ top: number; left: number; minWidth?: number; side: Side }>({
    top: -9999,
    left: -9999,
    side: initialSide(placement),
  })

  const update = useCallback(() => {
    const a = anchorRef.current
    const f = floatingRef.current
    if (!a || !f) return
    const r = a.getBoundingClientRect()
    const fw = Math.max(f.offsetWidth, matchWidth ? r.width : 0)
    const fh = f.offsetHeight
    const vw = window.innerWidth
    const vh = window.innerHeight
    let top: number
    let left: number
    let side: Side

    if (placement === 'right' || placement === 'left') {
      side = placement
      left = placement === 'right' ? r.right + offset : r.left - offset - fw
      if (placement === 'right' && left + fw > vw - MARGIN) {
        left = r.left - offset - fw
        side = 'left'
      } else if (placement === 'left' && left < MARGIN) {
        left = r.right + offset
        side = 'right'
      }
      top = r.top + r.height / 2 - fh / 2
    } else {
      const below = r.bottom + offset
      const above = r.top - offset - fh
      const fitsBelow = below + fh <= vh - MARGIN
      const fitsAbove = above >= MARGIN
      if (placement === 'top') side = fitsAbove || !fitsBelow ? 'top' : 'bottom'
      else side = fitsBelow || !fitsAbove ? 'bottom' : 'top'
      top = side === 'bottom' ? below : above
      if (placement === 'bottom-end') left = r.right - fw
      else if (placement === 'bottom' || placement === 'top') left = r.left + r.width / 2 - fw / 2
      else left = r.left
    }

    left = Math.min(Math.max(MARGIN, left), Math.max(MARGIN, vw - fw - MARGIN))
    top = Math.min(Math.max(MARGIN, top), Math.max(MARGIN, vh - fh - MARGIN))
    setPos({ top, left, minWidth: matchWidth ? r.width : undefined, side })
  }, [anchorRef, floatingRef, placement, offset, matchWidth])

  useLayoutEffect(() => {
    if (!open) return
    update()
    const onChange = () => update()
    window.addEventListener('resize', onChange)
    window.addEventListener('scroll', onChange, true)
    let ro: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onChange)
      if (floatingRef.current) ro.observe(floatingRef.current)
      if (anchorRef.current) ro.observe(anchorRef.current)
    }
    return () => {
      window.removeEventListener('resize', onChange)
      window.removeEventListener('scroll', onChange, true)
      ro?.disconnect()
    }
  }, [open, update, anchorRef, floatingRef])

  return {
    style: { position: 'fixed', top: pos.top, left: pos.left, minWidth: pos.minWidth },
    side: pos.side,
  }
}
