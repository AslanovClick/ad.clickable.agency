'use client'

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from './internal/cx'
import styles from './Tabs.module.css'

export interface TabItem<T extends string> {
  value: T
  label: ReactNode
  /** Small counter after the label. */
  count?: ReactNode
  disabled?: boolean
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  /** pill = segmented control (default); underline = text tabs with a red underline. */
  variant?: 'pill' | 'underline'
  size?: 'sm' | 'md'
  /** Prefix for tab / panel ids: tab `${idBase}-tab-${value}`, panel `${idBase}-panel-${value}`. */
  idBase?: string
  'aria-label'?: string
  className?: string
}

/**
 * Controlled tablist (roving focus, ←/→/Home/End). Render the active panel
 * yourself; give it `role="tabpanel"` and `id={`${idBase}-panel-${value}`}`.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = 'pill',
  size = 'md',
  idBase,
  className,
  'aria-label': ariaLabel,
}: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((i) => !i.disabled)
    const idx = enabled.findIndex((i) => i.value === value)
    let next: TabItem<T> | undefined
    if (e.key === 'ArrowRight') next = enabled[(idx + 1) % enabled.length]
    else if (e.key === 'ArrowLeft') next = enabled[(idx - 1 + enabled.length) % enabled.length]
    else if (e.key === 'Home') next = enabled[0]
    else if (e.key === 'End') next = enabled[enabled.length - 1]
    if (!next) return
    e.preventDefault()
    onChange(next.value)
    const target = next.value
    requestAnimationFrame(() => {
      const tabs = listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []
      Array.from(tabs)
        .find((el) => el.dataset.value === target)
        ?.focus()
    })
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cx(styles.list, styles[variant], size === 'sm' && styles.sm, className)}
    >
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            data-value={item.value}
            id={idBase ? `${idBase}-tab-${item.value}` : undefined}
            aria-controls={idBase ? `${idBase}-panel-${item.value}` : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cx(styles.tab, selected && styles.selected)}
          >
            <span>{item.label}</span>
            {item.count != null && <span className={styles.count}>{item.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
