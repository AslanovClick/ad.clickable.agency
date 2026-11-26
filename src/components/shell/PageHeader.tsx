import type { ReactNode } from 'react'
import { Eyebrow } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import styles from './PageHeader.module.css'

export interface PageHeaderProps {
  /** Small uppercase label with the red dot above the title (section name). */
  eyebrow?: ReactNode
  /** Colour of the eyebrow dot (default: accent red). */
  eyebrowDotColor?: string
  /** Page title (h1). */
  title: ReactNode
  /** Optional muted line under the title. */
  description?: ReactNode
  /** Buttons on the right; they wrap under the title on narrow screens. */
  actions?: ReactNode
  className?: string
}

/** Common page heading: eyebrow, h1 and actions. Works in server and client components. */
export function PageHeader({ eyebrow, eyebrowDotColor, title, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cx(styles.header, className)}>
      <div className={styles.text}>
        {eyebrow != null && <Eyebrow as="p" dotColor={eyebrowDotColor}>
            {eyebrow}
          </Eyebrow>}
        <h1 className={styles.title}>{title}</h1>
        {description != null && <p className={styles.description}>{description}</p>}
      </div>
      {actions != null && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
