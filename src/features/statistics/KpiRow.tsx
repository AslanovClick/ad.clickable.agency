'use client'

import { useTranslations } from 'next-intl'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { StatRow } from '@/lib/data/stats'
import type { Metric, StatColumn } from '@/lib/data/types'
import { fmtDate } from '@/lib/format'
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

type Tone = 'good' | 'bad' | 'neutral'

function deltaTone(m: Metric, diff: number): Tone {
  if (m === 'costs' || diff === 0) return 'neutral'
  // Lower CPC / CPM is better.
  const lowerIsBetter = m === 'cpc' || m === 'cpm'
  return (diff > 0) !== lowerIsBetter ? 'good' : 'bad'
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
  const pct = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  })
  const metrics = kpiMetrics(type, allowed)

  return (
    <section className={styles.section} aria-label={t('label')}>
      <ul className={styles.grid}>
        {metrics.map((m) => {
          const cur = current[m]
          const prev = previous[m]
          const hasPrev = prev > 0
          const ratio = hasPrev ? (cur - prev) / prev : 0
          const rounded = Math.round(ratio * 1000) / 1000
          const tone = deltaTone(m, rounded)
          const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus
          const deltaText = pct.format(Math.abs(rounded))
          const deltaLabel = rounded > 0 ? t('up', { value: deltaText }) : rounded < 0 ? t('down', { value: deltaText }) : t('flat')
          return (
            <li
              key={m}
              className={cx(styles.tile, m === 'costs' && styles.primary, m === 'costs' && metrics.length % 2 === 1 && styles.wide)}
            >
              <p className={styles.label}>
                {labels.column(m).replace(/, %$/, '')}
                {type === 'summary' && m === 'shows' && <span className={styles.note}>{t('showsNote')}</span>}
              </p>
              {loading ? (
                <>
                  <Skeleton width="70%" height={28} radius={8} className={styles.valueSkeleton} />
                  <Skeleton width="55%" height={12} />
                </>
              ) : (
                <>
                  <p className={styles.value}>
                    {labels.metricText(m, cur)}
                    {m === 'ctr' && <span className={styles.unit}>%</span>}
                  </p>
                  <p className={styles.compare}>
                    {hasPrev ? (
                      <>
                        <span className={cx(styles.delta, styles[tone])} aria-label={deltaLabel}>
                          <Icon aria-hidden="true" />
                          {deltaText}
                        </span>
                        <span className={styles.prev}>
                          {t('vs', { value: labels.metricText(m, prev) + (m === 'ctr' ? '%' : '') })}
                        </span>
                      </>
                    ) : (
                      <span className={styles.prev}>{t('noPrev')}</span>
                    )}
                  </p>
                </>
              )}
            </li>
          )
        })}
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
