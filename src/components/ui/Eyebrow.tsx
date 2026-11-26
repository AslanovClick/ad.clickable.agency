import type { CSSProperties, ReactNode } from 'react'
import { cx } from './internal/cx'
import styles from './Eyebrow.module.css'

export interface EyebrowProps {
  children: ReactNode
  as?: 'span' | 'p' | 'div' | 'h2' | 'h3'
  /** 6px red dot before the text (default true). */
  dot?: boolean
  /** Any CSS colour for the dot instead of the accent red (e.g. a format colour). */
  dotColor?: string
  className?: string
  id?: string
}

/** 12px uppercase label with wide tracking and the v3 red dot. */
export function Eyebrow({ children, as: Tag = 'span', dot = true, dotColor, className, id }: EyebrowProps) {
  return (
    <Tag
      id={id}
      className={cx(styles.eyebrow, dot && styles.dot, className)}
      style={dotColor ? ({ '--eyebrow-dot': dotColor } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  )
}
