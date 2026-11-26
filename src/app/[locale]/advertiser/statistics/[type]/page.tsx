import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { StatisticsFallback, StatisticsPage } from '@/features/statistics/StatisticsPage'
import type { StatsType } from '@/features/statistics/columns'
import { FORMAT_KEYS } from '@/lib/data/formats'
import { routing } from '@/i18n/routing'
import { statisticsMetadata } from '@/i18n/metadata'

export const generateMetadata = statisticsMetadata

export const dynamicParams = false

const TYPES: StatsType[] = ['summary', ...FORMAT_KEYS]

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TYPES.map((type) => ({ locale, type })))
}

export default async function StatisticsRoute({
  params,
}: {
  params: Promise<{ locale: string; type: string }>
}) {
  const { locale, type } = await params
  setRequestLocale(locale)
  const statsType = type as StatsType
  return (
    <Suspense fallback={<StatisticsFallback type={statsType} />}>
      <StatisticsPage key={statsType} type={statsType} />
    </Suspense>
  )
}
