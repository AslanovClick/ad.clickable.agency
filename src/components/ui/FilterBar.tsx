import type { FormEvent, ReactNode } from 'react'
import { Button } from './Button'
import { cx } from './internal/cx'
import styles from './FilterBar.module.css'

export interface FilterBarProps {
  /** Accessible name of the search landmark. */
  label: string
  /** Text of the submit button (the "Apply" label). */
  applyLabel: ReactNode
  onSubmit: () => void
  disabled?: boolean
  /** Put `FilterCell`s here. */
  children: ReactNode
  className?: string
}

/** One filter row in a card; nothing is filtered until the submit button is pressed. */
export function FilterBar({ label, applyLabel, onSubmit, disabled, children, className }: FilterBarProps) {
  return (
    <form
      className={cx(styles.row, className)}
      role="search"
      aria-label={label}
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      {children}
      <Button type="submit" variant="dark" disabled={disabled} className={styles.apply}>
        {applyLabel}
      </Button>
    </form>
  )
}

/** Small uppercase caption above one filter control. */
export function FilterCell({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.cell}>
      <span className={styles.label}>{label}</span>
      {children}
    </div>
  )
}
