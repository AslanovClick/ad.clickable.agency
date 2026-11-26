'use client'

import { useTranslations } from 'next-intl'
import type { StatRow } from '@/lib/data/stats'
import type { Metric, StatColumn } from '@/lib/data/types'
import { fmtDate } from '@/lib/format'
import { KpiTile } from '../shared/KpiTile'
import type { KpiPolarity } from '../shared/kpi'
import type { StatsType } from './columns'
import type { StatsLabels } from './useStatsLabels'
import styles from './KpiRow.module.css'

/**
 * KPI metrics of a page: Costs, Shows (if the type has it), Clicks, CTR (if the
 * type has it), CPC, Leads. Summary never shows CTR (clickunder has no shows).
 */
export function kpiMetrics(type: StatsType, allowed: StatColumn[]): Metric[] {
  const has = (m: Metric) => allowed.includes(m)
  const out: Metric[] = ['costs']
  if (has('shows')) out.push('shows')
  out.push('clicks')
  if (type !== 'summary' && has('ctr')) out.push('ctr')
  out.push('cpc', 'leads')
  return out
}

/** Costs are neutral; lower CPC / CPM is better; more of everything else is better. */
function metricPolarity(m: Metric): KpiPolarity {
  if (m === 'costs') return 'neutral'
  return m === 'cpc' || m === 'cpm' ? 'lower' : 'higher'
}

export interface KpiRowProps {
  type: StatsType
  allowed: StatColumn[]
  current: StatRow
  previous: StatRow
  previousPeriod: { from: string; to: string }
  labels: StatsLabels
  loading: boolean
}

export function KpiRow({ type, allowed, current, previous, previousPeriod, labels, loading }: KpiRowProps) {
  const t = useTranslations('statistics.kpi')
  const { locale } = labels
  const metrics = kpiMetrics(type, allowed)

  return (
    <section className={styles.section} aria-label={t('label')}>
      <ul className={styles.grid}>
        {metrics.map((m) => (
          <KpiTile
            key={m}
            label={labels.column(m).replace(/, %$/, '')}
            note={type === 'summary' && m === 'shows' ? t('showsNote') : undefined}
            value={labels.metricText(m, current[m])}
            unit={m === 'ctr' ? '%' : undefined}
            current={current[m]}
            previous={previous[m]}
            previousText={labels.metricText(m, previous[m]) + (m === 'ctr' ? '%' : '')}
            polarity={metricPolarity(m)}
            primary={m === 'costs'}
            loading={loading}
            className={m === 'costs' && metrics.length % 2 === 1 ? styles.wide : undefined}
          />
        ))}
      </ul>
      <p className={styles.caption}>
        {t('prevPeriod', {
          from: fmtDate(previousPeriod.from, locale),
          to: fmtDate(previousPeriod.to, locale),
        })}
      </p>
    </section>
  )
}
