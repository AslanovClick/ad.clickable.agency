'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { RotateCcw, SearchX } from 'lucide-react'
import { PageHeader } from '@/components/shell/PageHeader'
import { Button, Card, DateRangePicker, EmptyState, Skeleton } from '@/components/ui'
import { FORMATS } from '@/lib/data/formats'
import { useDemo } from '@/lib/data/store'
import type { StatsType } from './columns'
import { ColumnsMenu } from './ColumnsMenu'
import { ExportMenu } from './ExportMenu'
import { KpiRow } from './KpiRow'
import { StatsChart } from './StatsChart'
import { FilterChips, StatsFilters } from './StatsFilters'
import { StatsTable } from './StatsTable'
import { useStatsLabels } from './useStatsLabels'
import { useStatsQuery } from './useStatsQuery'
import styles from './StatisticsPage.module.css'

function StatsHeader({ type }: { type: StatsType }) {
  const t = useTranslations('statistics')
  const tn = useTranslations('nav')
  const tf = useTranslations('formats')
  return (
    <PageHeader
      eyebrow={tn('statistics')}
      eyebrowDotColor={type === 'summary' ? undefined : FORMATS[type].color}
      title={t(`titles.${type}`)}
      description={type === 'summary' ? t('description.summary') : t('description.format', { format: tf(type) })}
    />
  )
}

/** Statistics report: period, filters, columns, KPIs, daily chart, table and export. */
export function StatisticsPage({ type }: { type: StatsType }) {
  const t = useTranslations('statistics')
  const q = useStatsQuery(type)
  const labels = useStatsLabels()
  const campaigns = useDemo((s) => s.campaigns)
  const allBlocks = useDemo((s) => s.adBlocks)
  const adBlocks = useMemo(
    () => (type === 'summary' ? [] : allBlocks.filter((b) => b.format === type)),
    [allBlocks, type],
  )
  const busy = !q.hydrated
  const isEmpty = !q.loading && q.rows.length === 0

  return (
    <>
      <StatsHeader type={type} />

      <div className={styles.toolbar} role="group" aria-label={t('toolbar.label')}>
        <div className={styles.toolbarStart}>
          <DateRangePicker
            value={q.period}
            onChange={q.setPeriod}
            today={q.today}
            disabled={busy}
            aria-label={t('toolbar.period')}
          />
          <StatsFilters
            type={type}
            value={q.filters}
            onApply={q.setFilters}
            campaigns={campaigns}
            adBlocks={adBlocks}
            disabled={busy}
          />
        </div>
        <div className={styles.toolbarEnd}>
          <ColumnsMenu
            allowed={q.allowed}
            value={q.columns}
            onChange={q.setColumns}
            label={labels.column}
            disabled={busy}
          />
          <ExportMenu
            type={type}
            period={q.period}
            columns={q.columns}
            rows={q.rows}
            total={q.total}
            labels={labels}
            disabled={q.loading}
          />
        </div>
      </div>

      <FilterChips value={q.filters} onChange={q.setFilters} labels={labels} disabled={busy} />

      <KpiRow
        type={type}
        allowed={q.allowed}
        current={q.current}
        previous={q.previous}
        previousPeriod={q.previousPeriod}
        labels={labels}
        loading={q.loading}
      />

      {isEmpty ? (
        <Card padding="lg">
          <EmptyState
            icon={<SearchX />}
            title={t('empty.title')}
            text={t('empty.text')}
            action={
              <Button variant="dark" icon={<RotateCcw aria-hidden="true" />} onClick={q.resetFilters}>
                {t('empty.reset')}
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <StatsChart series={q.series} allowed={q.allowed} labels={labels} loading={q.loading} />
          <StatsTable
            columns={q.columns}
            rows={q.rows}
            total={q.total}
            labels={labels}
            loading={q.loading}
            empty={null}
          />
        </>
      )}
    </>
  )
}

/** Static fallback while the query string is read on the client (Suspense). */
export function StatisticsFallback({ type }: { type: StatsType }) {
  return (
    <>
      <StatsHeader type={type} />
      <div className={styles.toolbar}>
        <div className={styles.toolbarStart}>
          <Skeleton width={240} height={44} radius={999} />
          <Skeleton width={120} height={44} radius={999} />
        </div>
      </div>
      <div className={styles.fallbackKpis}>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} height={112} radius={24} />
        ))}
      </div>
      <Skeleton height={380} radius={24} />
    </>
  )
}
