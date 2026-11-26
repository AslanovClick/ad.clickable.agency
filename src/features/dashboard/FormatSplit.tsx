'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Card, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { Locale } from '@/i18n/routing'
import { FORMATS } from '@/lib/data/formats'
import type { FormatKey } from '@/lib/data/types'
import { fmtMoney, fmtMoneyWhole } from '@/lib/format'
import type { DashboardPeriod, FormatShare } from './useDashboardData'
import styles from './FormatSplit.module.css'

const SIZE = 176
const STROKE = 20
const R = (SIZE - STROKE) / 2
const C = 2 * Math.PI * R
/** Visual gap between neighbouring segments, in px along the ring. */
const GAP = 3

export interface FormatSplitProps {
  split: { total: number; items: FormatShare[] }
  days: DashboardPeriod
  loading: boolean
  className?: string
}

/** Donut of spend per format (format colours) with a legend of amounts and shares. */
export function FormatSplit({ split, days, loading, className }: FormatSplitProps) {
  const t = useTranslations('dashboard.split')
  const tf = useTranslations('formats')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const [active, setActive] = useState<FormatKey | null>(null)
  const share = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  })

  const visible = split.items.filter((i) => i.costs > 0).length
  let start = 0
  const segments = split.items.map((item) => {
    const full = item.share * C
    const len = visible > 1 ? Math.max(full - GAP, 0) : full
    const seg = { format: item.format, len, offset: start + (visible > 1 ? GAP / 2 : 0) }
    start += full
    return seg
  })

  return (
    <Card className={cx(styles.card, className)} title={t('title')} description={t('description', { count: days })}>
      <div className={styles.body}>
        <div className={styles.donut}>
          {loading ? (
            <Skeleton circle width={SIZE} height={SIZE} />
          ) : (
            <>
              <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} role="img" aria-label={t('chart')}>
                <circle className={styles.track} cx={SIZE / 2} cy={SIZE / 2} r={R} strokeWidth={STROKE} fill="none" />
                <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
                  {segments.map((s) => (
                    <circle
                      key={s.format}
                      data-segment={s.format}
                      className={cx(styles.segment, active !== null && active !== s.format && styles.dimmed)}
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={R}
                      fill="none"
                      stroke={FORMATS[s.format].color}
                      strokeWidth={STROKE}
                      strokeDasharray={`${s.len} ${C - s.len}`}
                      strokeDashoffset={-s.offset}
                      onMouseEnter={() => setActive(s.format)}
                      onMouseLeave={() => setActive(null)}
                    />
                  ))}
                </g>
              </svg>
              <div className={styles.center} aria-hidden="true">
                <span className={styles.centerLabel}>{t('total')}</span>
                <span className={styles.centerValue}>{fmtMoneyWhole(split.total, locale)}</span>
              </div>
            </>
          )}
        </div>

        <ul className={styles.legend} aria-label={t('title')}>
          {split.items.map((item) => (
            <li
              key={item.format}
              className={cx(styles.legendRow, active === item.format && styles.legendActive)}
              onMouseEnter={() => setActive(item.format)}
              onMouseLeave={() => setActive(null)}
            >
              <span className={styles.dot} style={{ background: FORMATS[item.format].color }} aria-hidden="true" />
              <span className={styles.name}>{tf(item.format)}</span>
              {loading ? (
                <Skeleton width={96} height={12} className={styles.valueSkeleton} />
              ) : (
                <>
                  <span className={styles.amount}>{fmtMoney(item.costs, locale)}</span>
                  <span className={styles.share}>{share.format(item.share)}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
