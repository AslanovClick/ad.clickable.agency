'use client'

import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { Card, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { DashboardPeriod } from './useDashboardData'
import styles from './SpendChart.module.css'

/** Recharts is loaded on the client only, after hydration. */
const SpendChartCanvas = dynamic(() => import('./SpendChartCanvas'), {
  ssr: false,
  loading: () => <Skeleton height="100%" radius={12} />,
})

export interface SpendChartProps {
  series: { date: string; costs: number; clicks: number }[]
  days: DashboardPeriod
  loading: boolean
  className?: string
}

/** Daily spend (area, left axis) and clicks (line, right axis). */
export function SpendChart({ series, days, loading, className }: SpendChartProps) {
  const t = useTranslations('dashboard.chart')
  return (
    <Card
      className={cx(styles.card, className)}
      title={t('title')}
      description={t('description', { count: days })}
      actions={
        <ul className={styles.legend}>
          <li className={styles.legendItem}>
            <span className={cx(styles.swatch, styles.swatchSpent)} aria-hidden="true" />
            {t('spent')}
          </li>
          <li className={styles.legendItem}>
            <span className={cx(styles.swatch, styles.swatchClicks)} aria-hidden="true" />
            {t('clicks')}
          </li>
        </ul>
      }
    >
      <div className={styles.plot}>
        {loading ? (
          <Skeleton height="100%" radius={12} />
        ) : (
          <SpendChartCanvas series={series} spentLabel={t('spent')} clicksLabel={t('clicks')} />
        )}
      </div>
    </Card>
  )
}
