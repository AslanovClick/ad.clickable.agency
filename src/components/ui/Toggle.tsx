'use client'

import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cx } from './internal/cx'
import styles from './Toggle.module.css'

export interface ToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'children' | 'role' | 'aria-checked'> {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Visible label (clicking it toggles). Without it pass aria-label. */
  label?: ReactNode
  description?: ReactNode
  size?: 'sm' | 'md'
  /** Label on the left of the switch. */
  labelFirst?: boolean
}

/** role="switch" button: Space/Enter toggle, on = near-black track. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  size = 'md',
  labelFirst = false,
  className,
  disabled,
  id,
  ...rest
}: ToggleProps) {
  const auto = useId()
  const switchId = id ?? `t${auto.replace(/:/g, '')}`
  const sw = (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(styles.track, checked && styles.on, size === 'sm' && styles.sm)}
      {...rest}
    >
      <span className={styles.knob} aria-hidden="true" />
    </button>
  )
  if (label == null && description == null) {
    return <span className={cx(styles.bare, className)}>{sw}</span>
  }
  return (
    <span className={cx(styles.root, labelFirst && styles.labelFirst, disabled && styles.disabled, className)}>
      {sw}
      <span className={styles.text}>
        {label != null && (
          <label htmlFor={switchId} className={styles.label}>
            {label}
          </label>
        )}
        {description != null && <span className={styles.description}>{description}</span>}
      </span>
    </span>
  )
}
