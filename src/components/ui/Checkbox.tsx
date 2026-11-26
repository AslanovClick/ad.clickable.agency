'use client'

import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check, Minus } from 'lucide-react'
import { cx } from './internal/cx'
import styles from './Checkbox.module.css'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'onChange' | 'defaultChecked'> {
  checked: boolean
  /** Partial selection: sets the native `indeterminate` property (reads as "mixed"). */
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  /** Accessible name and visible text. Omit only with aria-label. */
  label?: ReactNode
  /** Muted second line under the label. */
  description?: ReactNode
  className?: string
}

/** Native checkbox (keyboard + screen readers for free) with a custom 18px box. */
export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  description,
  className,
  disabled,
  ...rest
}: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    <label className={cx(styles.root, disabled && styles.disabled, className)}>
      <span className={styles.boxWrap}>
        <input
          ref={ref}
          type="checkbox"
          className={styles.input}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          {...rest}
        />
        <span className={cx(styles.box, (checked || indeterminate) && styles.on)} aria-hidden="true">
          {indeterminate ? <Minus strokeWidth={3} /> : <Check strokeWidth={3} />}
        </span>
      </span>
      {(label != null || description != null) && (
        <span className={styles.text}>
          {label != null && <span className={styles.label}>{label}</span>}
          {description != null && <span className={styles.description}>{description}</span>}
        </span>
      )}
    </label>
  )
}
