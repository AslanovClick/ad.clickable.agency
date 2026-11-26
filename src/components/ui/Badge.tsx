import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { cx } from './internal/cx'
import styles from './Badge.module.css'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'info' | 'dark' | 'outline'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  /** Any CSS colour (e.g. `var(--format-video)`); overrides the tone's colour for tint and dot. */
  color?: string
  /** Leading 6px dot in the badge colour. */
  dot?: boolean
  /** Pulsing dot (in-progress states). */
  pulse?: boolean
  size?: 'sm' | 'md'
  icon?: ReactNode
  children?: ReactNode
}

const TONE_COLOR: Record<BadgeTone, string | undefined> = {
  neutral: undefined,
  accent: 'var(--color-accent)',
  success: 'var(--status-active)',
  warning: 'var(--status-pause)',
  info: 'var(--status-review)',
  dark: undefined,
  outline: undefined,
}

export function Badge({
  tone = 'neutral',
  color,
  dot = false,
  pulse = false,
  size = 'md',
  icon,
  className,
  style,
  children,
  ...rest
}: BadgeProps) {
  const c = color ?? TONE_COLOR[tone]
  const vars = c ? ({ '--badge-c': c, ...style } as CSSProperties) : style
  return (
    <span
      className={cx(
        styles.badge,
        !(color && tone === 'neutral') && styles[tone],
        c && styles.tinted,
        size === 'sm' && styles.sm,
        className,
      )}
      style={vars}
      {...rest}
    >
      {dot && <span className={cx(styles.dot, pulse && styles.pulse)} aria-hidden="true" />}
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}
