import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cx } from './internal/cx'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = red accent (one per screen), dark = #0a0a0a, secondary = white with hairline border. */
  variant?: ButtonVariant
  size?: ButtonSize
  /** Leading icon (lucide element). */
  icon?: ReactNode
  /** Trailing icon; nudges right on hover (v3 arrow links). */
  iconRight?: ReactNode
  /** Shows a spinner, disables the button, sets aria-busy. */
  loading?: boolean
  fullWidth?: boolean
  ref?: Ref<HTMLButtonElement>
}

/** Class names of a Button, for styling a Link as a button. */
export function buttonClassName({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean } = {}): string {
  return cx(styles.btn, styles[variant], size === 'sm' && styles.sm, fullWidth && styles.full)
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  fullWidth = false,
  className,
  children,
  disabled,
  type = 'button',
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(buttonClassName({ variant, size, fullWidth }), loading && styles.loading, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className={styles.icon} aria-hidden="true">
          <LoaderCircle className={styles.spinner} />
        </span>
      ) : icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children != null && children !== false && <span className={styles.label}>{children}</span>}
      {iconRight && !loading && (
        <span className={cx(styles.icon, styles.iconRight)} aria-hidden="true">
          {iconRight}
        </span>
      )}
    </button>
  )
}
