'use client'

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cx } from './internal/cx'
import { useFloating, type Placement } from './internal/floating'
import { Portal } from './internal/Portal'
import styles from './Tooltip.module.css'

export interface TooltipProps {
  content: ReactNode
  /** One focusable element (button, link, icon wrapper with tabIndex=0). */
  children: ReactElement
  side?: 'top' | 'bottom' | 'left' | 'right'
  /** Hover delay in ms (focus shows immediately). */
  delay?: number
  disabled?: boolean
  className?: string
}

const PLACEMENT: Record<NonNullable<TooltipProps['side']>, Placement> = {
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
}

/** Dark bubble on hover/focus; adds aria-describedby to the child. Esc hides it. */
export function Tooltip({ content, children, side = 'top', delay = 300, disabled = false, className }: TooltipProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const wrapRef = useRef<HTMLSpanElement>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const { style, side: actualSide } = useFloating(anchorRef, tipRef, open, {
    placement: PLACEMENT[side],
    offset: 8,
  })

  useEffect(() => () => clearTimeout(timer.current), [])

  const show = (immediate: boolean) => {
    if (disabled || content == null || content === '') return
    anchorRef.current = (wrapRef.current?.firstElementChild as HTMLElement | null) ?? wrapRef.current
    clearTimeout(timer.current)
    if (immediate) setOpen(true)
    else timer.current = setTimeout(() => setOpen(true), delay)
  }
  const hide = () => {
    clearTimeout(timer.current)
    setOpen(false)
  }

  const child = isValidElement<{ 'aria-describedby'?: string }>(children)
    ? cloneElement(children, {
        'aria-describedby': open
          ? [children.props['aria-describedby'], id].filter(Boolean).join(' ')
          : children.props['aria-describedby'],
      })
    : children

  return (
    <>
      <span
        ref={wrapRef}
        className={styles.anchor}
        onMouseEnter={() => show(false)}
        onMouseLeave={hide}
        onFocus={() => show(true)}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) hide()
        }}
      >
        {child}
      </span>
      {open && (
        <Portal>
          <div
            ref={tipRef}
            id={id}
            role="tooltip"
            data-side={actualSide}
            className={cx(styles.tip, className)}
            style={style}
          >
            {content}
          </div>
        </Portal>
      )}
    </>
  )
}
