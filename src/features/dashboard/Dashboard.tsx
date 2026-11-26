'use client'

import { useLocale, useTranslations } from 'next-intl'
import { PageHeader } from '@/components/shell/PageHeader'
import { Skeleton, Tabs } from '@/components/ui'
import type { Locale } from '@/i18n/routing'
import { fmtDate } from '@/lib/format'
import { AdblockTip, useAdblockTipVisible } from './AdblockTip'
import { BalanceRunway } from './BalanceRunway'
import { FormatSplit } from './FormatSplit'
import { dayPart } from './greeting'
import { KpiCards } from './KpiCards'
import { QuickActions } from './QuickActions'
import { RecentMessages } from './RecentMessages'
import { SpendChart } from './SpendChart'
import { TopList } from './TopList'
import { DASHBOARD_PERIODS, useDashboardData, type DashboardPeriod } from './useDashboardData'
import { cx } from '@/components/ui/internal/cx'
import styles from './Dashboard.module.css'

function longDate(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d)
}

/** Advertiser home: greeting, quick actions, KPIs, trend, balance runway, splits, top lists, messages. */
export function Dashboard() {
  const t = useTranslations('dashboard')
  const tn = useTranslations('nav')
  const tc = useTranslations('common')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const d = useDashboardData()
  const tipVisible = useAdblockTipVisible()

  return (
    <div className={styles.root}>
      <PageHeader
        eyebrow={tn('dashboard')}
        title={
          d.hydrated ? (
            t(`greeting.${dayPart(d.today)}`, { name: tc('demoAccount') })
          ) : (
            <Skeleton width="min(520px, 80%)" height="1em" radius={10} />
          )
        }
        description={
          d.hydrated ? t('subtitle', { date: longDate(d.today, locale) }) : <Skeleton width={240} height={14} />
        }
        actions={<QuickActions />}
      />

      <div className={styles.toolbar}>
        <div className={styles.toolbarText}>
          <h2 className={styles.sectionTitle}>{t('period.title')}</h2>
          <p className={styles.caption}>
            {/* Dates depend on the visitor's clock: render them only on the client. */}
            {d.hydrated ? (
              d.hasPrevious ? (
                t('period.compare', {
                  count: d.days,
                  from: fmtDate(d.previous.from, locale),
                  to: fmtDate(d.previous.to, locale),
                })
              ) : (
                t('period.noCompare', { count: d.days })
              )
            ) : (
              <Skeleton width={260} height={12} />
            )}
          </p>
        </div>
        <Tabs<`${DashboardPeriod}`>
          size="sm"
          aria-label={t('period.label')}
          items={DASHBOARD_PERIODS.map((p) => ({ value: `${p}`, label: t('period.days', { count: p }) }))}
          value={`${d.days}`}
          onChange={(v) => d.setDays(Number(v) as DashboardPeriod)}
        />
      </div>

      <div className={styles.grid}>
        <KpiCards className={styles.full} current={d.kpis} previous={d.previousKpis} loading={d.loading} />
        <SpendChart className={styles.chart} series={d.series} days={d.days} loading={d.loading} />
        <BalanceRunway className={styles.runway} avgSpend={d.avgSpend} hydrated={d.hydrated} />
        <FormatSplit className={styles.third} split={d.split} days={d.days} loading={d.loading} />
        <TopList className={styles.third} kind="campaign" rows={d.topCampaigns} days={d.days} loading={d.loading} />
        <TopList className={styles.third} kind="adBlock" rows={d.topAdBlocks} days={d.days} loading={d.loading} />
        <RecentMessages
          className={cx(styles.messages, !tipVisible && styles.messagesWide)}
          hydrated={d.hydrated}
          today={d.today}
        />
        {tipVisible && <AdblockTip className={styles.tip} />}
      </div>
    </div>
  )
}
