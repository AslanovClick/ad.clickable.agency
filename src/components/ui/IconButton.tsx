import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { cx } from './internal/cx'
import styles from './IconButton.module.css'

export type IconButtonVariant = 'ghost' | 'secondary' | 'surface' | 'dark'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: ReactNode
  /** Accessible name (aria-label). Required: the button has no visible text. */
  label: string
  variant?: IconButtonVariant
  size?: 'sm' | 'md'
  /** Shows a small red dot (e.g. unread). */
  dot?: boolean
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  dot = false,
  className,
  type = 'button',
  ref,
  ...rest
}: IconButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cx(styles.btn, styles[variant], size === 'sm' && styles.sm, className)}
      {...rest}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {dot && <span className={styles.dot} aria-hidden="true" />}
    </button>
  )
}
