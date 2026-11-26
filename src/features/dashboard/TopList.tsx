'use client'

import type { CSSProperties } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, ChartNoAxesColumn } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { Card, EmptyState, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { FORMATS } from '@/lib/data/formats'
import type { StatRow } from '@/lib/data/stats'
import { useDemo } from '@/lib/data/store'
import { fmtMoney } from '@/lib/format'
import type { DashboardPeriod } from './useDashboardData'
import links from './links.module.css'
import styles from './TopList.module.css'

export interface TopListProps {
  kind: 'campaign' | 'adBlock'
  /** Up to 5 rows grouped by campaign or ad block, sorted by spend. */
  rows: StatRow[]
  days: DashboardPeriod
  loading: boolean
  className?: string
}

interface Item {
  id: number
  name: string
  href: string
  costs: number
  color?: string
  meta?: string
}

/** Top 5 campaigns or ad blocks by spend; the mini bar is the share of the leader. */
export function TopList({ kind, rows, days, loading, className }: TopListProps) {
  const t = useTranslations('dashboard.top')
  const tf = useTranslations('formats')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const campaigns = useDemo((s) => s.campaigns)
  const adBlocks = useDemo((s) => s.adBlocks)
  const share = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', { style: 'percent', maximumFractionDigits: 0 })

  const items: Item[] = rows.map((r) => {
    if (kind === 'campaign') {
      const id = Number(r.key.campaign)
      const c = campaigns.find((x) => x.id === id)
      return { id, name: c?.title ?? `#${id}`, href: `/advertiser/campaign/edit/?id=${id}`, costs: r.costs }
    }
    const id = Number(r.key.adBlock)
    const b = adBlocks.find((x) => x.id === id)
    const format = b?.format
    return {
      id,
      name: b?.title ?? `#${id}`,
      href: format ? `/advertiser/${format}/edit/?id=${id}` : '/advertiser/statistics/summary/',
      costs: r.costs,
      color: format ? FORMATS[format].color : undefined,
      meta: format ? tf(format) : undefined,
    }
  })
  const leader = items[0]?.costs ?? 0

  const title = kind === 'campaign' ? t('campaigns') : t('adBlocks')
  const footer =
    kind === 'campaign'
      ? { href: '/advertiser/campaign/list/', label: t('allCampaigns') }
      : { href: '/advertiser/statistics/summary/', label: t('statistics') }

  return (
    <Card
      className={cx(styles.card, className)}
      title={title}
      description={t('description', { count: days })}
      actions={
        <Link href={footer.href} className={links.more}>
          {footer.label}
          <ArrowRight aria-hidden="true" />
        </Link>
      }
    >
      {loading ? (
        <ol className={styles.list} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} className={styles.skeletonRow}>
              <Skeleton width="55%" height={12} />
              <Skeleton width={`${90 - i * 14}%`} height={4} radius={4} />
            </li>
          ))}
        </ol>
      ) : items.length === 0 ? (
        <EmptyState size="sm" icon={<ChartNoAxesColumn />} title={t('empty')} />
      ) : (
        <ol className={styles.list} aria-label={title}>
          {items.map((item, i) => {
            const ratio = leader > 0 ? item.costs / leader : 0
            return (
              <li key={item.id}>
                <Link href={item.href} className={styles.row}>
                  <span className={styles.rank} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={styles.main}>
                    <span className={styles.top}>
                      <span className={styles.name}>
                        {item.color && (
                          <span className={styles.dot} style={{ background: item.color }} aria-hidden="true" />
                        )}
                        <span className={styles.nameText}>{item.name}</span>
                      </span>
                      <span className={styles.value}>{fmtMoney(item.costs, locale)}</span>
                    </span>
                    <span className={styles.bottom}>
                      <span
                        className={styles.bar}
                        style={{ '--ratio': ratio, '--bar': item.color ?? 'var(--color-text)' } as CSSProperties}
                        title={t('share', { value: share.format(ratio) })}
                      >
                        <span className={styles.barFill} />
                      </span>
                      <span className={styles.meta}>
                        {item.meta ? `${item.meta} · ` : ''}#{item.id}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
