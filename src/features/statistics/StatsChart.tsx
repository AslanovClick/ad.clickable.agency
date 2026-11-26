'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { Card, Skeleton, Tabs } from '@/components/ui'
import type { StatRow } from '@/lib/data/stats'
import type { StatColumn } from '@/lib/data/types'
import type { StatsLabels } from './useStatsLabels'
import styles from './StatsChart.module.css'

export type ChartMetric = 'costs' | 'clicks' | 'shows' | 'leads'

/** Recharts is loaded on the client only, after hydration. */
const StatsChartCanvas = dynamic(() => import('./StatsChartCanvas'), {
  ssr: false,
  loading: () => <Skeleton height="100%" radius={12} />,
})

export interface StatsChartProps {
  series: StatRow[]
  allowed: StatColumn[]
  labels: StatsLabels
  loading: boolean
}

/** Area chart of one metric by day; metric picked with a segmented control. */
export function StatsChart({ series, allowed, labels, loading }: StatsChartProps) {
  const t = useTranslations('statistics.chart')
  const metrics: ChartMetric[] = allowed.includes('shows')
    ? ['costs', 'clicks', 'shows', 'leads']
    : ['costs', 'clicks', 'leads']
  const [picked, setPicked] = useState<ChartMetric>('costs')
  const metric = metrics.includes(picked) ? picked : 'costs'

  return (
    <Card
      className={styles.card}
      title={t('title')}
      description={t('description', { metric: labels.column(metric) })}
      actions={
        <Tabs
          size="sm"
          aria-label={t('metric')}
          items={metrics.map((m) => ({ value: m, label: labels.column(m) }))}
          value={metric}
          onChange={setPicked}
          className={styles.tabs}
        />
      }
    >
      <div className={styles.plot}>
        {loading ? (
          <Skeleton height="100%" radius={12} />
        ) : (
          <StatsChartCanvas series={series} metric={metric} labels={labels} />
        )}
      </div>
    </Card>
  )
}
