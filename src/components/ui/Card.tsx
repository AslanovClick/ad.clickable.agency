import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './internal/cx'
import { Eyebrow } from './Eyebrow'
import styles from './Card.module.css'

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  as?: 'section' | 'div' | 'article' | 'aside'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  eyebrow?: ReactNode
  title?: ReactNode
  /** Short muted line under the title. */
  description?: ReactNode
  /** Right side of the header (buttons, menus). */
  actions?: ReactNode
  /** Lift on hover (for clickable cards). */
  interactive?: boolean
  children?: ReactNode
}

/** White surface, --radius-lg, hairline border; sits on --color-bg-subtle. */
export function Card({
  as: Tag = 'section',
  padding = 'md',
  eyebrow,
  title,
  description,
  actions,
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  const hasHeader = eyebrow != null || title != null || actions != null || description != null
  return (
    <Tag
      className={cx(styles.card, styles[`pad-${padding}`], interactive && styles.interactive, className)}
      {...rest}
    >
      {hasHeader && (
        <header className={cx(styles.header, padding === 'none' && styles.headerPadded)}>
          <div className={styles.headings}>
            {eyebrow != null && <Eyebrow>{eyebrow}</Eyebrow>}
            {title != null && <h2 className={styles.title}>{title}</h2>}
            {description != null && <p className={styles.description}>{description}</p>}
          </div>
          {actions != null && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  )
}
