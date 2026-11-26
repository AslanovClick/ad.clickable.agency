import { Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import styles from './FormSkeleton.module.css'

/**
 * Loading placeholder for form pages (before the store is hydrated).
 * `layout="split"` mirrors the ad block form: section nav, cards and a side column.
 */
export function FormSkeleton({ layout = 'single' }: { layout?: 'single' | 'split' }) {
  if (layout === 'single') {
    return (
      <div className={styles.single} aria-busy="true">
        <Skeleton height={36} width="40%" radius={10} />
        <Skeleton height={220} radius={24} />
        <Skeleton height={280} radius={24} />
      </div>
    )
  }
  return (
    <div className={styles.splitWrap} aria-busy="true">
      <Skeleton height={36} width="36%" radius={10} />
      <div className={styles.split}>
        <div className={cx(styles.col, styles.nav)}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={36} radius={999} />
          ))}
        </div>
        <div className={styles.col}>
          <Skeleton height={300} radius={24} />
          <Skeleton height={220} radius={24} />
          <Skeleton height={360} radius={24} />
        </div>
        <div className={cx(styles.col, styles.aside)}>
          <Skeleton height={420} radius={24} />
        </div>
      </div>
    </div>
  )
}
