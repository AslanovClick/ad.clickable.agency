'use client'

import type { ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { deltaFormat, kpiDelta, type KpiPolarity } from './kpi'
import styles from './KpiTile.module.css'

export interface KpiTileProps {
  label: ReactNode
  /** Small lowercase note after the label (e.g. "excl. clickunder"). */
  note?: ReactNode
  /** Formatted value. */
  value: ReactNode
  /** Small unit after the value (e.g. "%"). */
  unit?: ReactNode
  /** Raw values for the delta; `null` means "not available" (no delta). */
  current?: number | null
  previous?: number | null
  /** Formatted previous value for "vs {value}". */
  previousText?: string
  polarity?: KpiPolarity
  /** Replaces the delta line with a plain note (tiles without a period comparison, e.g. Balance). */
  footnote?: ReactNode
  /** Dark tile (the headline figure). */
  primary?: boolean
  loading?: boolean
  /** Scale the value font with the tile width (narrow tiles in dense grids). */
  fit?: boolean
  className?: string
}

/** One KPI tile: label, value and the change vs the previous equal period. Rendered as `<li>`. */
export function KpiTile({
  label,
  note,
  value,
  unit,
  current = null,
  previous = null,
  previousText = '',
  polarity = 'neutral',
  footnote,
  primary = false,
  loading = false,
  fit = false,
  className,
}: KpiTileProps) {
  const t = useTranslations('statistics.kpi')
  const locale = useLocale()
  const d = kpiDelta(current, previous, polarity, deltaFormat(locale))
  const Icon = d.direction === 'up' ? ArrowUpRight : d.direction === 'down' ? ArrowDownRight : Minus
  const deltaLabel =
    d.direction === 'up' ? t('up', { value: d.text }) : d.direction === 'down' ? t('down', { value: d.text }) : t('flat')

  return (
    <li className={cx(styles.tile, primary && styles.primary, fit && styles.fit, className)}>
      <p className={styles.label}>
        {label}
        {note != null && <span className={styles.note}>{note}</span>}
      </p>
      {loading ? (
        <>
          <Skeleton width="70%" height={28} radius={8} className={styles.valueSkeleton} />
          <Skeleton width="55%" height={12} />
        </>
      ) : (
        <>
          <p className={styles.value}>
            {value}
            {unit != null && <span className={styles.unit}>{unit}</span>}
          </p>
          <p className={styles.compare}>
            {footnote != null ? (
              <span className={styles.prev}>{footnote}</span>
            ) : d.hasPrev ? (
              <>
                <span className={cx(styles.delta, styles[d.tone])} aria-label={deltaLabel}>
                  <Icon aria-hidden="true" />
                  {d.text}
                </span>
                <span className={styles.prev}>{t('vs', { value: previousText })}</span>
              </>
            ) : previous !== null && previous > 0 ? (
              // The current value is not available (e.g. eCPA without leads): show only the old one.
              <span className={styles.prev}>{t('vs', { value: previousText })}</span>
            ) : (
              <span className={styles.prev}>{t('noPrev')}</span>
            )}
          </p>
        </>
      )}
    </li>
  )
}
