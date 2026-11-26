'use client'

import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { Card, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { BalancePoint } from './balanceSeries'
import styles from './BalanceChart.module.css'

/** Recharts is loaded on the client only, after hydration. */
const BalanceChartCanvas = dynamic(() => import('./BalanceChartCanvas'), {
  ssr: false,
  loading: () => <Skeleton height="100%" radius={12} />,
})

export interface BalanceChartProps {
  series: BalancePoint[]
  loading: boolean
  className?: string
}

/** Running balance by day, with markers on the days money was credited. */
export function BalanceChart({ series, loading, className }: BalanceChartProps) {
  const t = useTranslations('balance.chart')
  const days = series.length || 90
  return (
    <Card
      className={cx(styles.card, className)}
      title={t('title')}
      description={t('description', { count: days })}
      actions={
        <ul className={styles.legend}>
          <li className={styles.legendItem}>
            <span className={cx(styles.swatch, styles.swatchBalance)} aria-hidden="true" />
            {t('balance')}
          </li>
          <li className={styles.legendItem}>
            <span className={cx(styles.swatch, styles.swatchTopUp)} aria-hidden="true" />
            {t('topUp')}
          </li>
        </ul>
      }
    >
      <div className={styles.plot} role="img" aria-label={t('aria', { count: days })}>
        {loading ? (
          <Skeleton height="100%" radius={12} />
        ) : (
          <BalanceChartCanvas series={series} labels={{ balance: t('balance'), topUp: t('topUp'), spent: t('spent') }} />
        )}
      </div>
    </Card>
  )
}
