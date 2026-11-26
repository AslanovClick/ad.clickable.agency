'use client'

import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { Check } from 'lucide-react'
import { cx } from './internal/cx'
import { useFloating } from './internal/floating'
import { useLayer, useOutsidePointer } from './internal/layers'
import { usePresence } from './internal/motion'
import { Portal } from './internal/Portal'
import styles from './Menu.module.css'

export type MenuItem =
  | {
      type?: 'item'
      key: string
      label: ReactNode
      icon?: ReactNode
      /** Muted text on the right (shortcut, count). */
      hint?: ReactNode
      onSelect: () => void
      danger?: boolean
      disabled?: boolean
    }
  | {
      type: 'checkbox'
      key: string
      label: ReactNode
      checked: boolean
      onChange: (checked: boolean) => void
      disabled?: boolean
    }
  | { type: 'separator'; key: string }
  | { type: 'label'; key: string; label: ReactNode }

/** Spread these onto your trigger element (Button / IconButton accept all of them). */
export interface MenuTriggerProps {
  ref: (el: HTMLElement | null) => void
  id: string
  onClick: (e: MouseEvent<HTMLElement>) => void
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void
  'aria-haspopup': 'menu'
  'aria-expanded': boolean
  'aria-controls': string | undefined
}

export interface MenuProps {
  /** Render prop: `trigger={(p) => <Button {...p}>Export</Button>}` */
  trigger: (props: MenuTriggerProps) => ReactNode
  items: MenuItem[]
  align?: 'start' | 'end'
  /** Min width of the list in px (default 200). */
  minWidth?: number
  /** Accessible name of the menu (defaults to the trigger via aria-labelledby). */
  'aria-label'?: string
  /** Static content above the items (e.g. profile name + e-mail). */
  header?: ReactNode
  className?: string
}

type Focusable = Exclude<MenuItem, { type: 'separator' } | { type: 'label' }>

function isFocusable(i: MenuItem): i is Focusable {
  return i.type !== 'separator' && i.type !== 'label' && !i.disabled
}

/**
 * Dropdown menu via portal. Opens on click / Enter / Space / ↓ and focuses
 * the first item; ↑↓ Home End move, Enter/Space select, Esc/Tab/outside close.
 * Checkbox items toggle without closing (column pickers).
 */
export function Menu({
  trigger,
  items,
  align = 'start',
  minWidth = 200,
  'aria-label': ariaLabel,
  header,
  className,
}: MenuProps) {
  const [open, setOpen] = useState(false)
  const { mounted, state } = usePresence(open, 140)
  const triggerRef = useRef<HTMLElement | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<'first' | 'last'>('first')
  const uid = useId()
  const triggerId = `${uid}-trigger`
  const menuId = `${uid}-menu`

  const { style, side } = useFloating(triggerRef, menuRef, mounted, {
    placement: align === 'end' ? 'bottom-end' : 'bottom-start',
    offset: 8,
  })

  const close = useCallback(() => setOpen(false), [])

  const focusItem = useCallback((which: 'first' | 'last' | number) => {
    const els = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([aria-disabled="true"])') ?? [],
    )
    if (els.length === 0) {
      menuRef.current?.focus({ preventScroll: true })
      return
    }
    const idx = which === 'first' ? 0 : which === 'last' ? els.length - 1 : which
    els[(idx + els.length) % els.length]?.focus({ preventScroll: true })
  }, [])

  useLayer(open, {
    containerRef: menuRef,
    onEscape: close,
    onTab: close,
    autoFocus: false,
    restoreFocus: true,
  })
  useOutsidePointer(open, [menuRef, triggerRef], close)

  const setMenuRef = useCallback(
    (el: HTMLDivElement | null) => {
      menuRef.current = el
      if (el && open) focusItem(pendingFocus.current)
    },
    [open, focusItem],
  )

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const els = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([aria-disabled="true"])') ?? [],
    )
    const idx = els.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      focusItem(idx + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      focusItem(idx < 0 ? 'last' : idx - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      focusItem('first')
    } else if (e.key === 'End') {
      e.preventDefault()
      focusItem('last')
    }
  }

  const triggerProps: MenuTriggerProps = {
    ref: (el) => {
      triggerRef.current = el
    },
    id: triggerId,
    onClick: () => {
      pendingFocus.current = 'first'
      setOpen((o) => !o)
    },
    onKeyDown: (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        pendingFocus.current = e.key === 'ArrowUp' ? 'last' : 'first'
        if (open) focusItem(pendingFocus.current)
        else setOpen(true)
      }
    },
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
  }

  return (
    <>
      {trigger(triggerProps)}
      {mounted && (
        <Portal>
          <div
            ref={setMenuRef}
            id={menuId}
            role="menu"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabel ? undefined : triggerId}
            data-state={state}
            data-side={side}
            className={cx(styles.menu, className)}
            style={{ ...style, minWidth: Math.max(minWidth, Number(style.minWidth ?? 0)) }}
            onKeyDown={onMenuKeyDown}
          >
            {header != null && <div className={styles.header}>{header}</div>}
            {items.map((item) => {
              if (item.type === 'separator') {
                return <div key={item.key} role="separator" className={styles.separator} />
              }
              if (item.type === 'label') {
                return (
                  <div key={item.key} className={styles.groupLabel} role="presentation">
                    {item.label}
                  </div>
                )
              }
              if (item.type === 'checkbox') {
                return (
                  <div
                    key={item.key}
                    role="menuitemcheckbox"
                    aria-checked={item.checked}
                    aria-disabled={item.disabled || undefined}
                    tabIndex={-1}
                    data-menu-item=""
                    className={cx(styles.item, item.disabled && styles.disabled)}
                    onClick={() => !item.disabled && item.onChange(!item.checked)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        if (!item.disabled) item.onChange(!item.checked)
                      }
                    }}
                  >
                    <span className={cx(styles.check, item.checked && styles.checkOn)} aria-hidden="true">
                      <Check strokeWidth={3} />
                    </span>
                    <span className={styles.label}>{item.label}</span>
                  </div>
                )
              }
              const select = () => {
                if (item.disabled) return
                setOpen(false)
                item.onSelect()
              }
              return (
                <div
                  key={item.key}
                  role="menuitem"
                  aria-disabled={item.disabled || undefined}
                  tabIndex={-1}
                  data-menu-item=""
                  className={cx(styles.item, item.danger && styles.danger, item.disabled && styles.disabled)}
                  onClick={select}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      select()
                    }
                  }}
                >
                  {item.icon != null && (
                    <span className={styles.icon} aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span className={styles.label}>{item.label}</span>
                  {item.hint != null && <span className={styles.hint}>{item.hint}</span>}
                </div>
              )
            })}
          </div>
        </Portal>
      )}
    </>
  )
}
