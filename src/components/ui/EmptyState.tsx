import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import { cx } from './internal/cx'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  title: ReactNode
  text?: ReactNode
  /** Lucide icon element (default Inbox). */
  icon?: ReactNode
  /** Button(s) / link under the text. */
  action?: ReactNode
  /** sm for table bodies and cards, md for full pages. */
  size?: 'sm' | 'md'
  className?: string
}

export function EmptyState({ title, text, icon, action, size = 'md', className }: EmptyStateProps) {
  return (
    <div className={cx(styles.root, size === 'sm' && styles.sm, className)}>
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <Inbox />}
      </span>
      <p className={styles.title}>{title}</p>
      {text != null && <p className={styles.text}>{text}</p>}
      {action != null && <div className={styles.action}>{action}</div>}
    </div>
  )
}
