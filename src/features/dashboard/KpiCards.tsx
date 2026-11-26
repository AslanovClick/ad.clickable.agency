'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { Locale } from '@/i18n/routing'
import { fmtMoney, fmtNumber } from '@/lib/format'
import { cx } from '@/components/ui/internal/cx'
import { KpiTile } from '../shared/KpiTile'
import type { KpiPolarity } from '../shared/kpi'
import type { DashboardKpis } from './useDashboardData'
import styles from './KpiCards.module.css'

type Key = keyof DashboardKpis

const ORDER: { key: Key; polarity: KpiPolarity }[] = [
  { key: 'costs', polarity: 'neutral' },
  { key: 'shows', polarity: 'higher' },
  { key: 'clicks', polarity: 'higher' },
  { key: 'ctr', polarity: 'higher' },
  { key: 'leads', polarity: 'higher' },
  // Lower cost per lead is better.
  { key: 'ecpa', polarity: 'lower' },
]

const LABEL_KEY: Record<Key, 'spent' | 'shows' | 'clicks' | 'ctr' | 'leads' | 'ecpa'> = {
  costs: 'spent',
  shows: 'shows',
  clicks: 'clicks',
  ctr: 'ctr',
  leads: 'leads',
  ecpa: 'ecpa',
}

export interface KpiCardsProps {
  current: DashboardKpis
  previous: DashboardKpis
  loading: boolean
  className?: string
}

/** Six KPI tiles for the period: Spent, Shows, Clicks, CTR (display formats), Leads, eCPA. */
export function KpiCards({ current, previous, loading, className }: KpiCardsProps) {
  const t = useTranslations('dashboard.kpi')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const pct = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  const text = (k: Key, v: number | null): string => {
    if (v === null) return '—'
    if (k === 'costs' || k === 'ecpa') return fmtMoney(v, locale)
    if (k === 'ctr') return pct.format(v)
    return fmtNumber(v, locale)
  }
  const note = (k: Key) => {
    if (k === 'shows' || k === 'ctr') return t('displayNote')
    if (k === 'ecpa') return t('ecpaNote')
    return undefined
  }

  return (
    <section className={cx(styles.section, className)} aria-label={t('label')}>
      <ul className={styles.grid}>
        {ORDER.map(({ key, polarity }) => {
          const cur = current[key]
          const prev = previous[key]
          return (
            <KpiTile
              key={key}
              fit
              // "eCPA" keeps its lower-case "e" inside the upper-case label row.
              label={key === 'ecpa' ? <span className={styles.keepCase}>{t('ecpa')}</span> : t(LABEL_KEY[key])}
              note={note(key)}
              value={text(key, cur)}
              unit={key === 'ctr' ? '%' : undefined}
              current={cur}
              previous={prev}
              previousText={text(key, prev) + (key === 'ctr' && prev !== null ? '%' : '')}
              polarity={polarity}
              primary={key === 'costs'}
              loading={loading}
            />
          )
        })}
      </ul>
    </section>
  )
}
