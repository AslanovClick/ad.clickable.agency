import type { CSSProperties } from 'react'
import { cx } from './internal/cx'
import styles from './Skeleton.module.css'

export interface SkeletonProps {
  /** CSS width (default 100%). */
  width?: number | string
  /** CSS height (default 12px). */
  height?: number | string
  /** CSS radius (default 6px); `circle` makes it round. */
  radius?: number | string
  circle?: boolean
  className?: string
  style?: CSSProperties
}

/** Shimmering placeholder (transform-only animation; static with reduced motion). */
export function Skeleton({ width = '100%', height = 12, radius = 6, circle = false, className, style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(styles.skeleton, className)}
      style={{ width, height, borderRadius: circle ? '50%' : radius, ...style }}
    />
  )
}

/** Several text-like lines; the last one is shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <span className={cx(styles.lines, className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 && lines > 1 ? '60%' : '100%'} />
      ))}
    </span>
  )
}
